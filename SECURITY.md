# Security

## Reporting a problem

Please report security problems privately through GitHub: open the **Security** tab of this repository and choose **Report a vulnerability** ([direct link](https://github.com/befields/arcade-remix/security/advisories/new)). Please don't open a public issue for a security problem.

You can expect a first reply within a week. Once a fix is ready, it ships in a new build of the game and the report is credited, unless you'd rather stay anonymous.

## What's in scope

The arcade is a static site: one HTML page per edition plus each game as a single offline HTML file. It makes no network requests, keeps only settings and a play count in the browser's local storage, and loads games from its own folder. Problems that break any of that are in scope, as are problems in the build and test tools in this repository. A problem inside a game belongs to that game's repository; the Contribute page links each one.

## How it's checked

Every push and pull request runs CodeQL, a dependency review and a gitleaks secret scan of the full history. An OWASP ZAP baseline scan of the published site runs on every push to main and weekly. Dependabot alerts on vulnerable dependencies and opens pull requests to fix them. CI also scans the built site for private or unwanted text. OpenSSF Scorecard runs weekly.
