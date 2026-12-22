/*
 * Football on Card - Realtime Room Adapter
 * Implements the presence-based room API over Supabase Realtime Presence
 * (with optional BroadcastChannel mode for 2-tab local browser testing).
 */
(function () {
  function randomId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID().slice(0, 12);
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function createSupabaseRoomProvider(url, anonKey) {
    let client = null;
    function getClient() {
      if (!client) {
        if (!window.supabase?.createClient) {
          throw new Error("Supabase SDK failed to load.");
        }
        client = window.supabase.createClient(url, anonKey, {
          realtime: { params: { eventsPerSecond: 10 } }
        });
      }
      return client;
    }

    return {
      async join(roomName) {
        const sb = getClient();
        const myId = randomId();
        let myPresence = {};
        let peerMap = new Map();
        let cachedList = [];
        let listeners = [];
        let disconnectListeners = [];
        let closed = false;
        let flushTimer = null;
        let tracking = false;
        let dirty = false;

        // Seed self so peers() immediately contains sameTab entry
        peerMap.set(myId, { peer: myId, kind: "viewer", sameTab: true, presence: myPresence });
        cachedList = Array.from(peerMap.values());

        const channel = sb.channel("room:" + roomName, {
          config: { presence: { key: myId } }
        });

        function rebuildPeers() {
          const state = channel.presenceState() || {};
          const nextMap = new Map();
          const joined = [];
          const left = [];

          for (const [key, metas] of Object.entries(state)) {
            if (!Array.isArray(metas) || !metas.length) continue;
            const latest = metas[metas.length - 1];
            const prev = peerMap.get(key);
            const rawPres = latest?.p && typeof latest.p === "object" ? latest.p : {};

            // Preserve object reference for `s` when serialized content is unchanged
            const pres = { ...rawPres };
            if (prev?.presence?.s && pres.s && JSON.stringify(prev.presence.s) === JSON.stringify(pres.s)) {
              pres.s = prev.presence.s;
            }
            const entry = {
              peer: key,
              kind: "viewer",
              sameTab: key === myId,
              presence: key === myId ? myPresence : pres
            };
            nextMap.set(key, entry);
            if (!prev) joined.push(entry);
          }

          if (!nextMap.has(myId)) {
            nextMap.set(myId, { peer: myId, kind: "viewer", sameTab: true, presence: myPresence });
          }

          for (const [key, prev] of peerMap.entries()) {
            if (key !== myId && !nextMap.has(key)) left.push(prev);
          }

          peerMap = nextMap;
          cachedList = Array.from(peerMap.values());
          return { joined, left };
        }

        function notify(change) {
          if (closed) return;
          for (const fn of listeners) {
            try { fn(change); } catch (e) { console.error(e); }
          }
        }

        channel.on("presence", { event: "sync" }, () => {
          notify(rebuildPeers());
        });

        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error("Connection timed out.")), 10000);
          channel.subscribe((status) => {
            if (status === "SUBSCRIBED") {
              clearTimeout(timer);
              resolve();
            } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
              clearTimeout(timer);
              if (!closed) {
                reject(new Error("Unable to connect to room server."));
                for (const fn of disconnectListeners) fn();
              }
            } else if (status === "CLOSED" && !closed) {
              closed = true;
              for (const fn of disconnectListeners) fn();
            }
          });
        });

        async function flushTrack() {
          if (closed || tracking || !dirty) return;
          tracking = true;
          dirty = false;
          try {
            await channel.track({ p: myPresence, ts: Date.now() });
          } catch (e) {
            console.error("Presence track failed:", e);
          } finally {
            tracking = false;
            if (dirty && !closed) {
              flushTimer = setTimeout(flushTrack, 55);
            }
          }
        }

        return {
          peers() {
            return cachedList;
          },
          presence(patch) {
            if (closed) return Promise.resolve();
            myPresence = { ...myPresence, ...patch };
            const selfEntry = peerMap.get(myId);
            if (selfEntry) selfEntry.presence = myPresence;
            dirty = true;
            if (!flushTimer && !tracking) {
              flushTimer = setTimeout(() => {
                flushTimer = null;
                flushTrack();
              }, 35);
            }
            return Promise.resolve();
          },
          onPeers(cb, onDisconnect) {
            if (typeof cb === "function") listeners.push(cb);
            if (typeof onDisconnect === "function") disconnectListeners.push(onDisconnect);
          },
          async leave() {
            if (closed) return;
            closed = true;
            clearTimeout(flushTimer);
            listeners = [];
            disconnectListeners = [];
            try { await channel.untrack(); } catch {}
            try { await sb.removeChannel(channel); } catch {}
          }
        };
      }
    };
  }

  function createLocalBroadcastProvider() {
    return {
      async join(roomName) {
        if (typeof BroadcastChannel === "undefined") {
          throw new Error("Local test mode requires BroadcastChannel support.");
        }
        const myId = randomId();
        let myPresence = {};
        const peerMap = new Map();
        peerMap.set(myId, { peer: myId, kind: "viewer", sameTab: true, presence: myPresence });
        let listeners = [];
        let closed = false;
        const bc = new BroadcastChannel("foc-local:" + roomName);

        function emit(joined = [], left = []) {
          if (closed) return;
          for (const fn of listeners) {
            try { fn({ joined, left }); } catch (e) { console.error(e); }
          }
        }

        bc.onmessage = (ev) => {
          if (closed) return;
          const msg = ev.data;
          if (!msg || msg.id === myId) return;
          if (msg.type === "hello") {
            bc.postMessage({ type: "state", id: myId, p: myPresence });
          }
          if (msg.type === "state" || msg.type === "hello") {
            const prev = peerMap.get(msg.id);
            const pres = { ...(msg.p || {}) };
            if (prev?.presence?.s && pres.s && JSON.stringify(prev.presence.s) === JSON.stringify(pres.s)) {
              pres.s = prev.presence.s;
            }
            const entry = { peer: msg.id, kind: "viewer", sameTab: false, presence: pres };
            peerMap.set(msg.id, entry);
            emit(prev ? [] : [entry], []);
          } else if (msg.type === "bye") {
            const prev = peerMap.get(msg.id);
            if (prev) {
              peerMap.delete(msg.id);
              emit([], [prev]);
            }
          }
        };

        bc.postMessage({ type: "hello", id: myId, p: myPresence });

        return {
          peers() {
            return Array.from(peerMap.values());
          },
          presence(patch) {
            if (closed) return Promise.resolve();
            myPresence = { ...myPresence, ...patch };
            peerMap.set(myId, { peer: myId, kind: "viewer", sameTab: true, presence: myPresence });
            bc.postMessage({ type: "state", id: myId, p: myPresence });
            return Promise.resolve();
          },
          onPeers(cb) {
            if (typeof cb === "function") listeners.push(cb);
          },
          async leave() {
            if (closed) return;
            closed = true;
            bc.postMessage({ type: "bye", id: myId });
            bc.close();
            listeners = [];
          }
        };
      }
    };
  }

  window.FOCRoom = {
    isConfigured() {
      const cfg = window.FOC_CONFIG || {};
      return Boolean((cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) || cfg.LOCAL_TEST_MODE);
    },
    async getProvider() {
      const cfg = window.FOC_CONFIG || {};
      if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
        return createSupabaseRoomProvider(cfg.SUPABASE_URL.trim(), cfg.SUPABASE_ANON_KEY.trim());
      }
      if (cfg.LOCAL_TEST_MODE) {
        return createLocalBroadcastProvider();
      }
      throw new Error("UNCONFIGURED");
    }
  };
})();
