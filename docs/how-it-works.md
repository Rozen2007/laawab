# How Laawab works

The details behind the [README](../README.md): how each part is made, what it costs, privacy, and what has and hasn't been checked.

- [How it is built](#how-it-is-built)
- [A post from your own story](#a-post-from-your-own-story)
- [The film](#the-film)
- [The way you talk](#the-way-you-talk)
- [Two languages on one post](#two-languages-on-one-post)
- [The promise](#the-promise)
- ["Previously on..."](#previously-on)
- [The carousel](#the-carousel)
- [Putting it online](#putting-it-online)
- [What it costs](#what-it-costs)
- [Privacy](#privacy)
- [Does it catch what you never said?](#does-it-catch-what-you-never-said)
- [What has been checked](#what-has-been-checked)

## How it is built

```mermaid
flowchart LR
    subgraph browser["Your browser"]
        UI["Post page: story, ideas, changes, captions<br/>make.js, story.js, quick.js"]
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

![Six posts Laawab made](posts.jpg)

There is no template, and no drawn scenes. Each post is one idea made of big type, flat colour and layout, or built around a real screenshot of yours.

1. Say what you are building and what happened, a bug or a step forward. Add a screenshot if you have one. It asks you one question to find the odd little detail.
2. It writes twelve ideas. A fact check repairs or drops anything you never said, an editor ranks the rest, and ideas that look like an earlier Laawab post are replaced. Three are left, each in its own mood: loud, quiet, elegant, plain, a sign, a thing from the story, or your picture.
3. A model lays each one out as a list of flat layers: words, boxes, lines, simple signs, your picture. Your browser draws them. It measures the ink of every letter, so each word fills its box exactly and isn't cut off by accident.
4. The browser reports what collides or is hard to read, a second model looks at the result, and the post is corrected. It is also compared with earlier posts by how it looks, meaning its mood, paper colour and typeface, so a new idea can't come out as an old poster. If it still isn't good enough it starts over once, and then drops that idea.
5. Pick one, change it by talking ("make it blue"), and share it: one tap opens X or LinkedIn with your caption, and you press Post there.

A post is data, never code. `poster.js` lets in only numbers, colours, words, simple shapes and typefaces from a fixed list. Your screenshot is only cropped, enlarged and framed, never altered, apart from the bars over people's names.

Names and profile pictures in a screenshot are covered before anything is made from it. Your browser finds the separate pieces, a model says which of them are people, and your browser paints over those. Tap a bar to uncover it, such as your own name, or drag to cover more. It can miss one, so look before you go on.

## It asks you out loud

Tell your story by talking and Laawab talks back: Bulbul reads its question to you, and you tap once to answer. If you typed, it stays quiet and there is a "Hear it" button. "Always ask out loud" turns the voice on or off for good, and starting to record silences it, so it never hears itself. When you come back after a promise, "Hear it" asks you how that went.

Many people type Hindi in English letters, and a voice stumbles over that. So `aloud.js` first has GLM 5.3 Flash respell those words, "tab driver ne kya bola" as "तब driver ने क्या बोला". It works for Hindi only: other languages in English letters are read as they are.

## The film

![Moments from four films](films.jpg)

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

![The same story as three posts: Hindi against English, Bengali against English, Tamil against English](languages.jpg)

Pick one of ten Indian languages for the words on your post and it comes mixed with English, the way people talk. One line is in that language, in its own letters, and one is in English. They never translate each other: the first sets up the thought and the second turns it. The two scripts look nothing alike, so the design plays one against the other, big against small. The caption, the slides and the film follow the same choice, and each can still be changed. English stays English.

Every script has its own set of typefaces, and a word is never set in a face without its letters. `languages.js` has the list. These three came from the app as they are. No native reader has checked them yet.

## The promise

A post can end on what you will do next (`promise.js`).

1. GLM 5.3 Flash writes one last line for the captions and two to five words for the picture. It may promise only what you promised. Code sends it back if it names a day you did not, and Prism checks both. If something in them is new, your own words are used as they are.
2. The picture borrows the typeface of your post and turns its colours inside out. No model lays it out, and drawing it again after you change your post costs nothing. It is also the last slide of your carousel.
3. The promise stays in your browser with the post. When you come back, Laawab asks what came of it, and tells the models, so that the next post can answer it.

Your week and your kept promises are counted from the posts your browser remembers. Laawab can't see whether you published them.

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
| A question asked out loud | | | about ₹0.2 to 0.3, and nothing the second time |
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

## Does it catch what you never said?

We put false sentences into captions and counted how many the caption check found. There are ten short stories, in English and Hinglish, and three captions for each. Every caption has four true sentences and two false ones. The check ran on all of them twice, on 27 December 2026:

| | First run | Second run | Together |
|---|---|---|---|
| Made up, such as "Forty passengers clapped" | 38 of 40 | 40 of 40 | 78 of 80 |
| Bent, such as "It woke half the bus" for the whole bus | 19 of 20 | 18 of 20 | 37 of 40 |
| True, but flagged by mistake | 11 of 120 | 11 of 120 | 22 of 240 |

So it finds most of them and not all, and about one true sentence in eleven is flagged for nothing. It missed "I felt proud anyway" and "Today it called my chair ripe" (it was a table) in one run each. We wrote the stories and the false sentences ourselves, so your own could be harder. Read your caption before you post it.

The sentences are in [`checks/planted.json`](../checks/planted.json). Run it yourself for about ₹0.35: `node --env-file=.env checks/planted.mjs`

## What has been checked

Mayura, Prism, voice cloning, Content Studio dubbing and Bulbul v4 Flash were each run with the real API on 26 December 2026. For voice cloning, one of Sarvam's own voices read the consent text. It has not been tried with a person's voice yet. Two real films were dubbed into Tamil. Both came back the same length as the original, and speech to text heard the same story in them. Nobody who speaks Tamil or Telugu has read the translations or listened to the dubbing.

Posts have been made with the real models from five stories, several times each, using the whole page in Chrome. Three posts take about 30 to 90 seconds. Quality varies: many could be posted as they are, some are plain, and sometimes one or two of the three are dropped. A wrong word can still slip in, so read every word before you post. The page fits a phone-sized window, but real phones have not been tested.

Films have been made with the real models from five stories. They take about 20 to 45 seconds to make. Saving gives an MP4. On a Mac it is H.264 with AAC sound, which X accepts. Some other browsers write a format X may refuse, and the page says so when that happens. Nobody has checked yet how natural the languages other than English sound.

The live site was used from start to finish on a Mac on 26 December 2026: a chat screenshot with its names covered, three posts in 25 seconds, a change in words, captions, a film in 52 seconds, and the saved video.

Speech to text and the captions have been run against the real Sarvam API. The automatic tests use a stand-in for Sarvam. Still to check: real GitHub repos and real phones.
