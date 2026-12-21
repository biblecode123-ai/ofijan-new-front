/**
 * User agents that get page metadata (title, description, canonical, Open
 * Graph) inside <head> instead of streamed into <body>.
 *
 * On pages rendered per request (department and exam pages), Next.js sends
 * the page first and appends the metadata tags to <body> later, unless the
 * visitor's user agent matches `htmlLimitedBots`. Its built-in list covers
 * Bing, the Google crawlers other than Googlebot and the link-preview bots,
 * but not the AI crawlers (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot,
 * CCBot and others). Those don't run JavaScript and read the canonical and
 * description from <head>, so they saw pages with no canonical tag.
 *
 * Setting `htmlLimitedBots` replaces the built-in list, so this keeps it
 * (copied from next/dist/shared/lib/router/utils/html-bots.js, Next 16.3)
 * and adds any crawler that names itself a bot, crawler or spider, plus the
 * AI fetchers whose names don't. People in browsers keep streamed metadata.
 */
const NEXT_DEFAULT_HTML_LIMITED_BOTS =
  "[\\w-]+-Google|Google-[\\w-]+|Chrome-Lighthouse|Slurp|DuckDuckBot|baiduspider|yandex|sogou|bitlybot|tumblr|vkShare|quora link preview|redditbot|ia_archiver|Bingbot|BingPreview|applebot|facebookexternalhit|facebookcatalog|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|SkypeUriPreview|Yeti|googleweblight";

const CRAWLERS_AND_AI_FETCHERS =
  "bot\\b|bot/|crawler|spider|ChatGPT-User|Claude-User|Perplexity-User|MistralAI-User|anthropic-ai|cohere-ai|meta-external|Google-Extended";

export const HTML_LIMITED_BOTS = new RegExp(
  `${NEXT_DEFAULT_HTML_LIMITED_BOTS}|${CRAWLERS_AND_AI_FETCHERS}`,
  "i",
);
