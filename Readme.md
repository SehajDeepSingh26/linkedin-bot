# LinkedIn Bot

Automate engagement with LinkedIn content through programmatic interaction with a Chrome browser instance.


This project is just for fun.

## Purpose

This project automates the process of liking posts on LinkedIn feed pages. The bot connects to an existing Chrome browser session via remote debugging protocol and performs automated interactions with LinkedIn's interface.

## Prerequisites

- Node.js (v12 or higher)
- npm or yarn
- Chrome browser
- Puppeteer library (specified in package.json)

## Setup

Before running the script, start Chrome with remote debugging enabled:

```bash
chrome.exe --remote-debugging-port=9222 --user-data-dir="C:\chrome-dev-profile"
```

In case chrome.exe doesn't work, add the path of chrome.exe instead of chrome.exe
```js
 C:\Program Files\Google\Chrome\Application\chrome.exe
``` 

OR you can execute ```npm run browser``` as mentioned below in the usage.
 

Then ensure you are logged into LinkedIn in the Chrome browser instance before executing the bot.

## Configuration

Edit the CONFIG object in linkedin-liker.js to customize:

- `email` and `password` - LinkedIn credentials
- `targetUrl` - Target LinkedIn profile or company URL
- `isCompanyPage` - Boolean to specify page type
- `maxPostsToLike` - Maximum number of posts to process
- `minDelay` and `maxDelay` - Delay between interactions in milliseconds
- `headless` - Browser visibility setting
- `slowMo` - Simulation slowdown in milliseconds

## Installation

```bash
npm install
```

## Usage

```bash
    npm run browser
```
This opens a browser, Log in here with your LinkedIn profile creds.

```bash
    npm run dev
```

The bot will connect to the Chrome instance, navigate to the specified URL, load posts, and automatically like eligible content.

# Warning
Do not run this file repeatedly, as it could trigger linkedin's bot detection, which may result in the account ban due to bot activity. Be aware, I do not hold any responsibility.

