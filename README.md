# Seljan Aliyeva — personal website

My personal website for the SITE 1101 Principles of Information Systems individual project at ADA University.

Live site: https://iamselcan.github.io/

## Pages and features

| Page | What it has |
|---|---|
| `index.html` (Home) | My photo, my name, a short introduction, the words "Creative, Curious, Ambitious" and an "Explore My World" button that goes to About Me. |
| `about.html` (About Me) | My Childhood, My Education – ADA School (with my graduation photo), My Love for Astronomy (a space-themed section with Saturn), My Interests and My Future Goals. |
| `projects.html` (My Projects) | Three project cards (Logic Gates, Hour of Code, Robotics: Line-Following Robot). Each has a title, a description, an image and its YouTube video. The video plays on the page: the card shows a thumbnail first and loads a youtube-nocookie player only when you click it. |
| `journey.html` (My Journey) | An interactive game. You walk a curly-haired girl through six scenes (Childhood, Growing Up, ADA School, Graduation, ADA University, Robotics Lab) with the arrow keys or the on-screen buttons, and collect one memory per scene. Each memory shows a short caption, and a counter shows how many of the 6 you have. The same six scenes and captions are also listed as text below the game, and that list is what you see when JavaScript is off. |

On every page:
- The navigation has Home, About Me, My Projects, My Journey and a GitHub icon.
- The footer has my name, ADA University, the GitHub repository link and placeholders for my other social links.

Design: a lilac, lavender and white "scrapbook" style, with soft animations that turn off when the visitor's system asks for reduced motion. The pages work from 320px phone screens up to desktop and can be used with the keyboard.

Built with plain HTML, CSS and JavaScript only: no frameworks, no build step. It is hosted on GitHub Pages.

## Folder structure

```
.
├── .gitignore
├── .nojekyll
├── README.md
├── index.html
├── about.html
├── projects.html
├── journey.html
├── docs/
│   └── ai-chat-full.md    my full Claude Code conversation for this project
├── game/                  My Journey game, shown inside journey.html
│   ├── index.html
│   ├── game.css
│   └── game.js
└── assets/
    ├── css/
    │   ├── base.css       shared styles: colors, fonts, nav, footer, buttons, photo frames
    │   └── pages.css      page layouts
    ├── fonts/
    │   ├── caveat-700-latin.woff2
    │   └── nunito-latin.woff2
    ├── images/
    │   ├── childhood.jpg
    │   ├── favicon.svg
    │   ├── graduation.jpg, graduation-640.jpg
    │   ├── interests.jpg, interests-600.jpg
    │   ├── saturn.jpg, saturn-800.jpg
    │   ├── theatre.jpg, theatre-600.jpg
    │   └── projects/
    │       ├── project-1.jpg
    │       ├── project-2.jpg
    │       └── project-3.jpg
    └── js/
        ├── main.js        mobile menu and photo scroll-in animation
        └── video.js       click-to-play YouTube videos
```

## Run it locally

You need Python 3. In the project folder, run:

```
python -m http.server 8000
```

Then open http://localhost:8000/ in a browser. Using a local server instead of opening the files directly makes the game frame and videos behave as they do on GitHub Pages.

## AI chat log

[`docs/ai-chat-full.md`](docs/ai-chat-full.md) has my full Claude Code conversation for this project, every session in time order. It contains my messages and Claude's replies word for word. Tool calls and hidden reasoning are left out, email addresses are removed and personal folder paths are shortened.

## Credits

- The My Journey game was created with Google Gemini (Canvas) and integrated into the site with Claude Code. While integrating it, the game's inline CSS and JavaScript were moved into `game/game.css` and `game/game.js`. A few changes were made so it fits the page and works for more visitors: the game fills its frame, hidden popup cards can't be reached with Tab or by screen readers, older browsers get a fallback for one drawing function, and drawing pauses while the game is off screen. The gameplay, art and captions were not changed.
- Saturn image: NASA/JPL/Space Science Institute (public domain).
- Fonts: Caveat and Nunito (SIL Open Font License), served from this site.
- Photos: my own.
- The website was built with Claude Code.
