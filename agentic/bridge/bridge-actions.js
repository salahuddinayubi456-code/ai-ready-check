// The actions AI-Ready Check shares with other agent sites, through its action bridge.
// When another site's assistant calls this network, the bridge loads this file in a hidden
// frame on this site's origin, which has no page. Only the names in the manifest's
// "actions.agentTools" reach a partner's agents.

/**
 * Shares one read with every agent site: an AI-readiness check of a public website.
 *
 * The check reads only public pages of the site it is given, so any site may call it.
 * It never sees what a visitor did on this page.
 */
class BridgeActions {
  /**
   * The public check service that the page itself uses.
   */
  static API = "https://ai-ready-check.salahuddinayubi456.workers.dev";

  /**
   * Every site on the web: the result holds only what the checked site publishes.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.checkWebsiteAction());
  }

  /**
   * Describe the shared check. It has the page action's name and input, so the network's
   * instructions fit both.
   *
   * :return: The action definition.
   */
  static checkWebsiteAction() {
    return {
      name: "check_website",
      description: "Check whether AI shopping agents can read a business website: fetches the site and scores it out of 100. Takes about 10 seconds. Returns the score, each check with its status and the titles of the suggested fixes, or ok false with the reason. Changes nothing. The fix code itself is shown on the AI-Ready Check page.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["url"],
        properties: {
          url: {
            type: "string",
            minLength: 3,
            maxLength: 300,
            description: "The website address, such as example.com.",
          },
          kind: {
            type: "string",
            enum: ["auto", "restaurant", "store", "service"],
            description: "The type of business, or auto.",
          },
        },
      },
      execute: BridgeActions.checkWebsite,
    };
  }

  /**
   * Run the check on the public service.
   *
   * :param args: The validated arguments with url and optional kind.
   * :return: A promise of the report summary, or {ok: false, reason}.
   */
  static async checkWebsite(args) {
    const kind = args.kind || "auto";
    const response = await fetch(`${BridgeActions.API}/api/check?url=${encodeURIComponent(args.url)}&kind=${kind}`);
    const data = await response.json();
    if (data.error) {
      return { ok: false, reason: data.error };
    }
    return {
      ok: true,
      url: data.url,
      score: data.score,
      grade: data.gradeText || data.grade,
      checks: data.checks.map((c) => ({ label: c.label, status: c.status, points: `${c.earned} / ${c.weight}`, detail: c.detail })),
      fixes: data.fixes.map((f) => f.title),
      page: `https://salahuddinayubi456-code.github.io/ai-ready-check/?url=${encodeURIComponent(args.url)}`,
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
