# Laawab

**Your build was a bawaal. Make it laawab.**

Your build is a series. Laawab writes the next episode.

Laawab turns what happened while you were building into a post that could only be yours. You say what you made and what went wrong. The post takes its shape from that moment, not from a template, so no two look the same.

The name is *bawaal*, which means chaos, read backwards. *Laawab* means brilliant.

Built for the Sarvam Year-End Hackathon, for the Post More Online track.

> **Where it stands, 26 December 2026.** Two things work: a single post designed from your story, with its captions, and a comedy show performed by your bugs. Videos and carousels designed the same way are planned. Below, yellow boxes work today and dashed boxes are planned.

## How you use it

```mermaid
flowchart TD
    A["Say what you built and what happened<br/>talk in your language, or type"] --> B["Add a real screenshot<br/>or your commits, if you want"]
    B --> C["Asks one question<br/>to find the unusual part"]
    C --> D["Three different ideas,<br/>each from your own moment"]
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

    B --> S["Or a comedy show<br/>performed by your bugs"]
    S --> T["Save as a video<br/>or four pictures"]
    T --> M["Drafts for X and LinkedIn"]
    M --> L

    classDef now fill:#ffc21a,stroke:#2a0a10,color:#2a0a10
    classDef next fill:#ffffff,stroke:#b3172b,color:#2a0a10,stroke-dasharray:6 4
    class A,B,C,D,E,F,G,J,K,L,S,T,M now
    class H,I next
```

Dashed is planned, in this order: video with voices, carousel, then a series of posts if there is time.

## How it is built

```mermaid
flowchart LR
    subgraph browser["Your browser"]
        UI["Post page: story, ideas, changes, captions<br/>make.js, story.js"]
        SHOWUI["Comedy show page<br/>show.js"]
        MIC["Microphone to WAV<br/>recorder.js"]
        STAGE["Stage: draws the show, plays the voices,<br/>saves video and pictures<br/>stage.js"]
        LS[("localStorage<br/>keys to take your shows down")]
        FRAME["Draws the post, fits every word to its box,<br/>measures what is hard to read<br/>paint.js"]
    end
    subgraph server["Node 22 server, no packages"]
        API["API, input checks, daily limits<br/>server.js"]
        WRITER["Prompts, and rules for what<br/>may go on stage<br/>writer.js"]
        SARV["Sarvam calls<br/>sarvam.js"]
        GH["Commit reader<br/>github.js"]
        MEM[("Memory<br/>unshared shows, about 2 hours")]
        DESIGN["Question, ideas, fact check, similarity check,<br/>layout and review<br/>designer.js"]
        POSTER["What a post may contain<br/>poster.js"]
    end
    subgraph sarvam["Sarvam AI"]
        STT["Saaras v4<br/>speech to text"]
        LLM["Token Factory<br/>GLM 5.3, GLM 5.3 Flash,<br/>DeepSeek V4.1 Flash, Gemma 4"]
        TTS["Bulbul v3<br/>text to speech"]
    end
    DISK[("Disk<br/>only shows hung in the hall<br/>store.js")]
    PAST[("Disk<br/>one line per kind of post used<br/>store.js")]
    FONTS["Google Fonts<br/>fonts.js"]
    HUB["GitHub API<br/>public commits"]

    MIC --> UI
    MIC --> SHOWUI
    UI --> API
    UI --> FRAME
    SHOWUI --> API
    SHOWUI --> STAGE
    SHOWUI --> LS
    API --> WRITER --> SARV
    API --> SARV
    API --> GH --> HUB
    API --> MEM
    API --> DISK
    SARV --> STT
    SARV --> LLM
    SARV --> TTS
    API --> DESIGN --> SARV
    DESIGN --> POSTER
    API --> PAST
    API --> FONTS

    classDef now fill:#ffc21a,stroke:#2a0a10,color:#2a0a10
    class UI,SHOWUI,MIC,STAGE,LS,FRAME,API,WRITER,SARV,GH,MEM,DESIGN,POSTER,STT,LLM,TTS,DISK,PAST,FONTS,HUB now
```

The Sarvam key stays on the server and is never sent to the browser.

## A post from your own story

![Six posts Laawab made](docs/posts.jpg)

There is no template, and no drawn scenes. Each post is one idea made of big type, flat colour and layout, or built around a real screenshot of yours.

1. Say what you built and what went wrong. Add a screenshot if you have one. It asks you one question to find the odd little detail.
2. It writes twelve ideas. A fact check repairs or drops anything you never said, an editor ranks the rest, and ideas that look like an earlier Laawab post are replaced. Three are left, each in its own mood: loud, quiet, elegant, plain, a sign, a thing from the story, or your picture.
3. A model lays each one out as a list of flat layers: words, boxes, lines, simple signs, your picture. Your browser draws them. It measures the ink of every letter, so each word fills its box exactly and isn't cut off by accident.
4. The browser reports what collides or is hard to read, a second model looks at the result, and the post is corrected. It is also compared with earlier posts by how it looks, meaning its mood, paper colour and typeface, so a new idea can't come out as an old poster. If it still isn't good enough it starts over once, and then drops that idea.
5. Pick one, change it by talking ("make it blue"), and download it with captions for X and LinkedIn.

A post is data, never code. `poster.js` lets in only numbers, colours, words, simple shapes and typefaces from a fixed list. Your screenshot is only cropped, enlarged and framed, never altered, apart from the bars over people's names.

Names and profile pictures in a screenshot are covered before anything is made from it. Your browser finds the separate pieces, a model says which of them are people, and your browser paints over those. Tap a bar to uncover it, such as your own name, or drag to cover more. It can miss one, so look before you go on.

## The comedy show

![A card on stage with The Bug, The API Key and The Deadline](docs/stage.png)

1. Drop in the card you made in the hackathon Studio, or just type your name. Name and track are read off the picture, and you can fix them.
2. Talk about what went wrong, or type it. Add commits from a public GitHub repo if you like, and untick any you want left out.
3. Your card swings on stage and argues with up to three characters: The Bug, The API Key, The Deadline, The Laptop and The Chai. It can be played in 11 languages.
4. Save the show as a video or as a four-picture comic, with separate drafts for LinkedIn and X. Paste a few of your old posts and the drafts copy how you write.
5. Get one posting idea for each day until 29 December. You post everything yourself.
6. If you want, hang it in the hall, where other builders can watch it.

Your photo is never changed or animated. The card moves, not the face.

## Sarvam models

| Model | What it does here | Code |
|---|---|---|
| Saaras v4 | Turns the spoken story into text | `sarvam.js`, `listen` |
| Bulbul v3 | Gives each character its own voice, pitch and pace | `sarvam.js`, `speak` |
| GLM 5.3 (Token Factory) | Finds the ideas and lays out the posts | `designer.js`, `findIdeas`, `design` |
| GLM 5.3 Flash (Token Factory) | Asks the question, reads your screenshot, checks facts, spots ideas that are too alike, looks at finished posts and corrects them | `designer.js`, `askOne`, `checkFacts`, `review`, `redesign` |
| GLM 5.3 Flash (Token Factory), with DeepSeek V4.1 Flash and Gemma 4 as understudies | Writes the play, the post drafts and the daily ideas | `writer.js`, `writeShow`, `writePosts` |
| Gemma 4 (Token Factory) | Reads the name and track printed on the card | `writer.js`, `readCard` |

Code, not the model, decides what reaches the stage: at most three characters, ten short lines, and no unknown roles. The punchline is never cut.

## Run it

Needs Node 22. There is nothing to install.

```bash
cp .env.example .env   # add your Sarvam key
node --env-file=.env server.js
npm test               # uses a stand-in for Sarvam, no key needed
```

Without a key you can still open the comedy show, hang your card and watch a silent sample.

## Privacy

Your story, recordings, commits, screenshots, sample posts and card go to Sarvam's models. Posts and screenshots are not kept. When you pick a post, a single line about what kind it was goes on a list, so the next person gets something else. The model is told to leave out names and anything personal. Google Fonts is told which letters a post uses, sorted, and not the words. A screenshot goes to Sarvam's models once as it is, to find the names in it. After that only the covered copy is used. Messages are not covered, so crop out private ones before you add it, and ask before you show what somebody else wrote.

For the comedy show, a finished show stays in the server's memory for about two hours, so you can hang it. Nothing is saved to disk unless you hang it. Then the card picture, title, name, track, captions and voices are kept, and anyone can see them. The browser that hung it can take it down, which deletes the files. `ADMIN_KEY` can take down any show.

## What has been checked

Posts have been made with the real models from five stories, several times each, using the whole page in Chrome. Three posts take about 30 to 90 seconds. Quality varies: many could be posted as they are, some are plain, and sometimes one or two of the three are dropped. A wrong word can still slip in, so read every word before you post. The page fits a phone-sized window, but real phones have not been tested.

For the show, scripts, post drafts, speech to text and voices have been run against the real Sarvam API, with a script and a voice in all 11 languages. Nobody has checked yet how natural each language sounds. A show takes about 15 to 35 seconds to write and voice. The browser tests use a stand-in for Sarvam. Still to check: real Studio cards, real GitHub repos and phones. Scripts can still slip in a detail you never mentioned, so watch the show before you post it.
