// Registers AI-Ready Check's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Each action wraps a function the page itself uses (App.page in app.js).
import { App } from "./app.js";

/**
 * Describes the page's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.checkWebsiteAction());
    actions.register(SiteActions.getFixAction());
  }

  /**
   * The read action that returns the report now shown on the page.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_page_state",
      description: "Read the AI-readiness report now shown on this page: the website checked, its score out of 100, each check with its status, points, detail and why it matters, and the numbered list of copy-paste fixes. Also says whether a check is running. Call it before answering about the current report, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state as plain JSON data.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * The action that runs a new check and shows its report on the page.
   *
   * :return: The action definition.
   */
  static checkWebsiteAction() {
    return {
      name: "check_website",
      description: "Check whether AI shopping agents can read a business website: fetches the site, scores it out of 100 and shows the report on this page, replacing any earlier report. Takes about 10 seconds. Use the address the visitor gave. Returns the report (score, checks, numbered fixes without their code), or ok false with the reason, such as a site that could not be reached.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["url"],
        properties: {
          url: {
            type: "string",
            minLength: 3,
            maxLength: 300,
            description: "The website address the visitor gave, such as example.com or https://example.com/menu.",
          },
          kind: {
            type: "string",
            enum: ["auto", "restaurant", "store", "service"],
            description: "The type of business, if the visitor said it. Use auto when they did not.",
          },
        },
      },
      execute: SiteActions.checkWebsite,
    };
  }

  /**
   * Run the check through the page's own check function.
   *
   * :param args: The validated arguments with url and optional kind.
   * :return: The report summary, or {ok: false, reason}.
   */
  static checkWebsite(args) {
    return App.page.checkSite(args.url, args.kind || "auto");
  }

  /**
   * The read action that returns one fix's code from the report on the page.
   *
   * :return: The action definition.
   */
  static getFixAction() {
    return {
      name: "get_fix_code",
      description: "Get the copy-paste code of one fix from the report now on this page, by its number in the report's fixes list from website_get_page_state or website_check_website. Returns its title, where to put it and the code, or ok false with a reason.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["number"],
        properties: {
          number: {
            type: "integer",
            minimum: 1,
            maximum: 20,
            description: "The fix number from the report's fixes list.",
          },
        },
      },
      execute: SiteActions.getFix,
    };
  }

  /**
   * Return one fix through the page's own report.
   *
   * :param args: The validated arguments with the fix number.
   * :return: The fix, or {ok: false, reason}.
   */
  static getFix(args) {
    return App.page.getFix(args.number);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
