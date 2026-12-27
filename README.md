# Laawab

**Your build was a bawaal. Make it laawab.**

Your build is a series. Laawab writes the next episode.

**[Try it live](https://laawab.onrender.com/)**. If nobody has used it for a while, the first page takes about a minute to wake up. Press "See a finished one" to look at a whole run without typing or waiting.

[![A tour of the app, from one story to a post, a film, a carousel and a recap. Click to watch it with sound](docs/demo.gif)](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@83195b69279555090b7f96aec03ef4218032085d/docs/demo.mp4)

**[▶ Watch the demo with sound](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@83195b69279555090b7f96aec03ef4218032085d/docs/demo.mp4)**, a narrated tour of everything it does, in 73 seconds. The bus alarm is an example story, and the posts, films and captions are what Laawab really made from it. The waiting is cut.

| What Laawab does | What’s new in it |
|---|---|
| [![Product video, 30 seconds. Click to watch it with sound](docs/product.gif)](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/product.mp4) | [![What’s new, 30 seconds: two languages on one post, a recap, dubbing. Click to watch it with sound](docs/whats-new.gif)](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/whats-new.mp4) |
| **[▶ Watch, 30 seconds](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/product.mp4)** | **[▶ Watch, 30 seconds](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/whats-new.mp4)** |

The videos open and play in your browser.

## What it is for

You want to post more about what you build. You sit down, and it comes out as "excited to share". So you post once, and then never again.

With Laawab you say what happened today, the way you would tell a friend, in your own language. It comes back as a designed post, a short film or a carousel, with captions for X and LinkedIn that sound like you. Use it **to track your progress**, a step at a time, or **when you find a bug**. Tomorrow it shows you your last post and asks what happened since, so your build turns into a series.

## What is different

- **No templates.** Post writers give everybody the same card with other words. Here the idea comes from what happened to you, and the layout from the idea. A list of what others have posted keeps the next one from looking alike.
- **It doesn't make things up for you.** Every caption is read by two checkers against what you said. Sarvam Prism gives each sentence a probability, and what you never said is taken out or shown to you.
- **The words are the film.** There is no stock footage and no drawn pictures. The words are counted, struck out and shoved off the page in time with the voice, and the last frame is your post.
- **It remembers, but not on a server.** Your series stays in your own browser. It asks what happened since, and turns your last posts into a "Previously on..." film.
- **It costs less than a third of what it did.** Three posts went from ₹3.4 in credits to between ₹0.6 and ₹1. [How](#what-it-costs).

The name is *bawaal*, which means chaos, read backwards. Built for the Sarvam Year-End Hackathon, for the Post More Online track.

## Set it up

You need Node 22 and a [Sarvam key](https://indus.sarvam.ai/key-management). There are no packages to install.

```bash
git clone https://github.com/Rozen2007/laawab && cd laawab
cp .env.example .env              # put your key after SARVAM_API_KEY=
node --env-file=.env server.js    # then open http://localhost:3000
npm test                          # uses a stand-in for Sarvam, no key needed
```

Without a key the page opens and shows the finished example, but it can't make posts.

## Built with Sarvam AI

Every model in Laawab runs on Sarvam AI. No other AI provider is used.

| Sarvam product | What it does in Laawab | Code | Run with the real API |
|---|---|---|---|
| **Saaras v4**, speech to text | You tell your story, answer the question and ask for changes by talking, in your own mix of languages | `sarvam.js`, `listen` | Yes |
| **Bulbul v3**, text to speech | Speaks the films, in English, Hindi and nine more Indian languages | `sarvam.js`, `speak` | Yes |
| **Token Factory**: GLM 5.3 | Steps in for ideas, films, slides and layouts when GLM 5.3 Flash fails twice | `designer.js`, `film.js`, `carousel.js` | Yes |
| **Token Factory**: GLM 5.3 Flash | Has the ideas, writes the words of the films and slides, lays out the posts, scenes and slides, asks the question, reads your screenshot, finds the names in it, checks facts, looks at finished posts and corrects them, hears how you talk, writes and checks the captions | `designer.js`, `writer.js` | Yes |
| **Token Factory**: DeepSeek V4.1 Flash, Gemma 4 | Step in when another model does not answer | `writer.js`, `designer.js` | Yes |
| **Sarvam Prism**, Decisions API | Scores the ideas next to the editor, and flags sentences in a caption or a slide that you never said | `designer.js`, `weigh`, `writer.js`, `unsaid` | Yes |
| **Mayura**, translation | Turns a caption into one of ten Indian languages mixed with English, or into English | `sarvam.js`, `translate`, `writer.js`, `translatePost` | Yes |
| **Voice cloning**, which Sarvam also offers in Content Studio | Speaks a film in your own voice, after you read out that you agree | `sarvam.js`, `speakLike`, `own-voice.js` | Yes |
| **Content Studio**, dubbing | Turns a finished film into another of twelve languages, in the same voice and with the same timing | `sarvam.js`, `startDub`, `dub.js` | Yes |
| **Bulbul v4 Flash**, text to speech | On trial for English and Hindi films. Off unless `BULBUL=v4-flash` is set | `film.js`, `voiceFor` | Yes |

## How you use it

```mermaid
flowchart TD
    A["Say what you built and what happened<br/>talk in your language, or type"] --> B["Add a real screenshot<br/>or your commits, if you want"]
    B --> C["Asks one question<br/>to find the unusual part"]
    C --> T["Listens to how you talk"]
    T --> D["Three different ideas,<br/>each from your own moment"]
    D --> E{"Too close to an<br/>earlier Laawab post?"}
    E -- "yes, think again" --> D
    E -- no --> F["You pick one"]
    F --> G["Single image"]
    F --> H["Short video with voices"]
    F --> I["Carousel"]
    G --> J["Change it by talking<br/>'make it blue'"]
    H --> J
    I --> J
    J --> K["Download it, with drafts<br/>for X and LinkedIn"]
    K --> L["You post it yourself"]
    L -. "tomorrow: what happened since?" .-> A

    classDef now fill:#ffc21a,stroke:#2a0a10,color:#2a0a10
    class A,B,C,D,E,F,G,H,I,J,K,L,T now
```

## How it is built

```mermaid
flowchart LR
    subgraph browser["Your browser"]
        UI["Post page: story, ideas, changes, captions<br/>make.js, story.js"]
        SERIES["Your last posts, kept on your device,<br/>and their recap<br/>series.js, recap.js"]
        COVER["Covers names and faces in a screenshot<br/>photo.js, cover.js"]
        FILM["Plays the film in time with the voice,<br/>and saves it as a video<br/>film.js, camera.js"]
        MIC["Microphone to WAV<br/>recorder.js"]
        FRAME["Draws the post, fits every word to its box,<br/>measures what is hard to read<br/>paint.js"]
    end
    subgraph server["Node 22 server, no packages"]
        API["API, input checks, limits<br/>server.js, limits.js"]
        WRITER["How you talk, and captions<br/>checked against your story<br/>writer.js"]
        SARV["Sarvam calls<br/>sarvam.js"]
        GH["Commit reader<br/>github.js"]
        DESIGN["Question, ideas, fact check, similarity check,<br/>layout and review<br/>designer.js, looks.js, brief.js"]
        SLIDES["The slides of a carousel<br/>carousel.js"]
        SCRIPT["What is said and what is seen,<br/>scene by scene<br/>film.js"]
        OWN["Did this person agree?<br/>own-voice.js"]
        POSTER["What a post may contain<br/>poster.js"]
    end
    subgraph sarvam["Sarvam AI"]
        STT["Saaras v4<br/>speech to text"]
        LLM["Token Factory<br/>GLM 5.3, GLM 5.3 Flash,<br/>DeepSeek V4.1 Flash, Gemma 4"]
        TTS["Bulbul v3 and v4 Flash<br/>text to speech"]
        CLONE["Voice cloning<br/>your own voice"]
        DUBBING["Content Studio dubbing<br/>the same voice, another language"]
        MAYURA["Mayura<br/>translation"]
        PRISM["Prism<br/>scores and checks"]
    end
    PAST[("Disk<br/>one line per kind of post used<br/>store.js")]
    FONTS["Google Fonts<br/>fonts.js"]
    HUB["GitHub API<br/>public commits"]

    MIC --> UI
    UI --> API
    UI --> COVER
    UI --> SERIES
    UI --> FILM --> FRAME
    UI --> FRAME
    API --> WRITER --> SARV
    API --> SARV
    API --> GH --> HUB
    SARV --> STT
    SARV --> LLM
    API --> DESIGN --> SARV
    DESIGN --> POSTER
    API --> SCRIPT --> SARV
    SCRIPT --> POSTER
    API --> SLIDES --> SARV
    SLIDES --> POSTER
    SARV --> TTS
    SARV --> CLONE
    SARV --> DUBBING
    SARV --> MAYURA
    SARV --> PRISM
    API --> OWN
    API --> PAST
    API --> FONTS

    classDef now fill:#ffc21a,stroke:#2a0a10,color:#2a0a10
    class UI,SERIES,COVER,FILM,SCRIPT,SLIDES,TTS,CLONE,DUBBING,MAYURA,PRISM,OWN,MIC,FRAME,API,WRITER,SARV,GH,DESIGN,POSTER,STT,LLM,PAST,FONTS,HUB now
```

The Sarvam key stays on the server and is never sent to the browser.

## A post from your own story

![Six posts Laawab made](docs/posts.jpg)

There is no template, and no drawn scenes. Each post is one idea made of big type, flat colour and layout, or built around a real screenshot of yours.

1. Say what you are building and what happened, a bug or a step forward. Add a screenshot if you have one. It asks you one question to find the odd little detail.
2. It writes twelve ideas. A fact check repairs or drops anything you never said, an editor ranks the rest, and ideas that look like an earlier Laawab post are replaced. Three are left, each in its own mood: loud, quiet, elegant, plain, a sign, a thing from the story, or your picture.
3. A model lays each one out as a list of flat layers: words, boxes, lines, simple signs, your picture. Your browser draws them. It measures the ink of every letter, so each word fills its box exactly and isn't cut off by accident.
4. The browser reports what collides or is hard to read, a second model looks at the result, and the post is corrected. It is also compared with earlier posts by how it looks, meaning its mood, paper colour and typeface, so a new idea can't come out as an old poster. If it still isn't good enough it starts over once, and then drops that idea.
5. Pick one, change it by talking ("make it blue"), and download it with captions for X and LinkedIn.

A post is data, never code. `poster.js` lets in only numbers, colours, words, simple shapes and typefaces from a fixed list. Your screenshot is only cropped, enlarged and framed, never altered, apart from the bars over people's names.

Names and profile pictures in a screenshot are covered before anything is made from it. Your browser finds the separate pieces, a model says which of them are people, and your browser paints over those. Tap a bar to uncover it, such as your own name, or drag to cover more. It can miss one, so look before you go on.

## The film

![Moments from four films](docs/films.jpg)

Press "Make the film" and your post gets a story: a voice tells what happened in a few lines, the words on screen act it out, and the last frame is the post itself. About 10 to 25 seconds, in English, Hindi or nine other Indian languages.

1. A model writes the lines, and a second one takes out what you never said.
2. A model lays out one flat scene for each line, with the post's own typefaces and colours. Only lettering: words are counted, struck out, stretched, shoved off the page. A word can carry over from one scene to the next, and into the post.
3. Bulbul speaks the lines. Each word on screen lands when it is said, going by its place in the English sentence, so other languages can be slightly off.
4. The browser measures the scenes, a model that can see corrects them, and code clears up what is still unreadable.
5. Change what is said, record it again, and save the video.

Or choose "My own voice". You read a short text aloud that says you agree, Saaras checks that those words were spoken, and Sarvam's voice cloning speaks the film like you. The recording goes along with each film and is not saved as a voice. It stays in your page until you close it.

### Dub it

A finished film can be heard in another language: English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu or Assamese. Sarvam's Content Studio dubs the voice and keeps it the same voice, your own too if you used it. It takes about a minute. The dubbed voice is as long as the first one and pauses in nearly the same places, so the words on screen still land on time. They stay in the first language.

Dubbing is the dearest step, at 40 rupees for a minute of film. So only a voice that Laawab made can be dubbed (the server signs each one), only up to 30 seconds, twice a day for each visitor and five times a day in all. "See a finished one" has a film dubbed into Tamil, which costs nothing to play.

## The way you talk

Before it writes anything, a model listens to how you told the story, and to a few of your old posts if you add them: which languages you mix, how long your sentences are, what you do when something goes wrong. You see the result as a few sentences ("You state things precisely, then undercut them"), and you can change them. Everything written in your name follows them: the words on the post, the film, the slides and the captions. The fact check never sees them, so nothing in them can pass for a fact.

## Two languages on one post

![The same story as three posts: Hindi against English, Bengali against English, Tamil against English](docs/languages.jpg)

Pick one of ten Indian languages for the words on your post and it comes mixed with English, the way people talk. One line is in that language, in its own letters, and one is in English. They never translate each other: the first sets up the thought and the second turns it. The two scripts look nothing alike, so the design plays one against the other, big against small. The caption, the slides and the film follow the same choice, and each can still be changed. English stays English.

Every script has its own set of typefaces, and a word is never set in a face without its letters. `languages.js` has the list. These three came from the app as they are. No native reader has checked them yet.

## "Previously on..."

Once a project has two posts or more, "Make a recap film" plays up to five of them as one short film: a title, a card for each day, and your real posts building themselves up, ending on the newest. One voice tells the story so far.

1. Your browser puts the scenes together from the posts it kept (`public/recap.js`). The title and the day cards borrow the typeface and colours of the post beside them, so every series looks like itself. No model lays anything out.
2. GLM 5.3 Flash writes one spoken line for each post, and a second model takes out what you never said (`recap.js`).
3. Bulbul, or your own voice, speaks it in one take. You can change the lines, dub it and save it like any other film.

It costs about ₹0.8, because only the voice-over is new.

## The carousel

If your story has steps, "Make the carousel" adds three to five slides after your post, from the beginning to where things stand now. If it is a single moment, it says so and leaves it at one post.

1. A model writes what each slide says, and a second one takes out what you never said.
2. A model lays the slides out as one piece of work in your post's typefaces and colours, with lettering only. Code takes out stray words and shapes, and reports words that are missing or out of order. A model that can see corrects them.
3. Change it by typing, then save it as a PDF, which is what LinkedIn takes, or as pictures for X. The PDF is made in your browser (`pdf.js`).

## Putting it online

`render.yaml` sets it up on Render's free plan: [deploy it](https://render.com/deploy?repo=https://github.com/Rozen2007/laawab), and paste your Sarvam key when their page asks. The key stays on the server and is never sent to a browser. A free copy sleeps after 15 quiet minutes and takes about a minute to wake, and it then forgets its list of used posts and its counts.

The server stops at a number of posts, films and checks a day, for each visitor and for everyone together. It also stops when the models have cost 150 rupees in a day. All limits are in `.env.example`.

## What it costs

**Three designed posts cost ₹3.4 in Sarvam credits at first. Now they cost ₹0.6 to ₹1, less than a third.** Without tax, on a few runs, so take the numbers as rough:

| | At first | 26 December | 27 December |
|---|---|---|---|
| Three posts, with captions | ₹3.4 | ₹1.2 to 1.9 | ₹0.6 to 1 |
| Three posts in two languages | | | about ₹1.5 |
| A film with a voice | ₹1.8 | about ₹1 | about ₹0.8 |
| A carousel | ₹1.6 | ₹0.4 to 0.7 | ₹0.3 to 0.5 |
| A caption in another language | | about ₹0.3 | about ₹0.3, and nothing the second time |
| Dubbing a film | | ₹7 to 9 | ₹7 to 9 |

How the cost came down:

- **The right model for each job.** GLM 5.3 Flash writes and lays out everything. Side by side on three stories, GLM 5.3 wrote films and slides no better, cost about ten times more a word and often ran out of time. Now it only steps in when the quick model fails twice.
- **Nothing thrown away.** The model often forgot the last row of its ideas, and Laawab threw all six away and paid again. Now it fills that row in itself.
- **Ask the cheap one again.** When a layout came back with broken JSON, a bigger model was asked, and one such answer cost ₹0.72, more than a whole set of three posts can. Now the quick one gets a second try first.
- **Fewer rounds.** A post or a film with one small thing left to fix is not sent back a second time.
- **Checks that cost a paisa.** Prism answers with probabilities and writes nothing, so scoring ideas and checking captions costs almost nothing.
- **Pay only for what you ask for.** Captions are translated one at a time, when you press the button.
- **A ceiling.** The server adds up what every call costs and stops at 150 rupees a day. `DEBUG_COST=1` prints the price of each call.

## Privacy

Your story, recordings, commits, screenshots and sample posts go to Sarvam's models. Laawab's server keeps none of it. Your last posts and the stories behind them stay in your own browser, and go along when you make the next one or a recap. Sarvam may keep a copy in the account the key belongs to: [their docs](https://docs.sarvam.ai/api/platform/data-retention) say API data stays until the workspace owner sets a period, and that zero days is possible for the models, so set that before you put a copy online. When you pick a post, a single line about what kind it was goes on a list, so the next person gets something else. For the limits, the server counts by internet address, scrambled, in memory only, until midnight in India. The model is told to leave out names and anything personal. Google Fonts is told which letters a post uses, sorted, and not the words. If you dub a film, its voice goes to Content Studio as a job, and Sarvam keeps the result there for a while. A screenshot goes to Sarvam's models once as it is, to find the names in it. After that only the covered copy is used. Messages are not covered, so crop out private ones before you add it, and ask before you show what somebody else wrote.

## What has been checked

Mayura, Prism, voice cloning, Content Studio dubbing and Bulbul v4 Flash were each run with the real API on 26 December 2026. For voice cloning, one of Sarvam's own voices read the consent text. It has not been tried with a person's voice yet. Two real films were dubbed into Tamil. Both came back the same length as the original, and speech to text heard the same story in them. Nobody who speaks Tamil or Telugu has read the translations or listened to the dubbing.

Posts have been made with the real models from five stories, several times each, using the whole page in Chrome. Three posts take about 30 to 90 seconds. Quality varies: many could be posted as they are, some are plain, and sometimes one or two of the three are dropped. A wrong word can still slip in, so read every word before you post. The page fits a phone-sized window, but real phones have not been tested.

Films have been made with the real models from five stories. They take about 20 to 45 seconds to make. Saving gives an MP4. On a Mac it is H.264 with AAC sound, which X accepts. Some other browsers write a format X may refuse, and the page says so when that happens. Nobody has checked yet how natural the languages other than English sound.

The live site was used from start to finish on a Mac on 26 December 2026: a chat screenshot with its names covered, three posts in 25 seconds, a change in words, captions, a film in 52 seconds, and the saved video.

Speech to text and the captions have been run against the real Sarvam API. The automatic tests use a stand-in for Sarvam. Still to check: real GitHub repos and real phones.
