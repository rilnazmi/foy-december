/* Minimal Supabase REST + RPC helper (no SDK bundle required). */
(function (global) {
  function cfg() {
    const c = global.FOY_SUPABASE || {};
    if (!c.url || !c.anonKey) {
      throw new Error("Missing Supabase config. Set url and anonKey in config.js");
    }
    return c;
  }

  function headers(extra) {
    const { anonKey } = cfg();
    return {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      "Content-Type": "application/json",
      ...extra,
    };
  }

  async function request(path, options = {}) {
    const { url } = cfg();
    const res = await fetch(`${url.replace(/\/$/, "")}${path}`, {
      ...options,
      headers: headers(options.headers || {}),
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      const msg =
        (data && (data.message || data.error_description || data.error)) ||
        text ||
        `HTTP ${res.status}`;
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function insertBallot({ email, voter, votes }) {
    return request("/rest/v1/ballots", {
      method: "POST",
      headers: {
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        email: String(email).trim().toLowerCase(),
        voter,
        votes,
      }),
    });
  }

  async function hasBallot(email) {
    const data = await request("/rest/v1/rpc/has_ballot", {
      method: "POST",
      body: JSON.stringify({ p_email: String(email).trim().toLowerCase() }),
    });
    return Boolean(data);
  }

  async function getReveal() {
    return request("/rest/v1/rpc/get_reveal", {
      method: "POST",
      body: "{}",
    });
  }

  function isConfigured() {
    const c = global.FOY_SUPABASE || {};
    return Boolean(c.url && c.anonKey);
  }

  global.FoyApi = {
    insertBallot,
    hasBallot,
    getReveal,
    isConfigured,
  };
})(window);
