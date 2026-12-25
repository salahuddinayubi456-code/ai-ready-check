# AI-Ready Check — open agentic website

This folder is the agentic version of AI-Ready Check, built for the **Open Agentic Web Challenge**.
It is published with GitHub Pages at <https://salahuddinayubi456-code.github.io/ai-ready-check/>.

The page is the same AI-Ready Check tool (score out of 100, plain-language checks, copy-paste fixes, English and Dari), plus an assistant that runs in the visitor's browser with their own LLM key.

## Agent network `ai_ready_check`

| Agent | Job | Tools |
| --- | --- | --- |
| `ai_ready_assistant` (front) | Runs a check for the address the visitor gives and explains the score, in English or Dari | `website_check_website`, `website_get_page_state`, `fix_guide` |
| `fix_guide` | Gives one fix's exact code from the report and short steps to add it | `website_get_page_state`, `website_get_fix_code` |

Site actions (`site-actions.js`, wrapping `App.page` in `app.js`, the same functions the page's own form uses):

| Action | Effect | What it does |
| --- | --- | --- |
| `get_page_state` | read | The report now on the page |
| `check_website` | write | Runs a check on the public check service and shows the report on the page (replaces the earlier report) |
| `get_fix_code` | read | One fix's code from the report |

Other agent websites can call the network. Through the action bridge (`bridge/bridge-actions.js`) every site may use `check_website` as a read, since it only reads public pages of the site it is given.

The assistant cannot edit or publish anything on the visitor's website. Contact forms on the page (Team Aina, feedback) are not agent tools.

## Build

GitHub Actions (`.github/workflows/pages.yml`) copies the agentify-website runtime from
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) at a pinned commit, builds
`ai_ready_check.network.json`, the discovery files and the bridge with `build_network.mjs`, and publishes this folder.

Check it like the judges do:

```shell
node conformance/check_site.mjs https://salahuddinayubi456-code.github.io/ai-ready-check/
```

The check service itself is the Cloudflare Worker in `src/` (`https://ai-ready-check.salahuddinayubi456.workers.dev`).
