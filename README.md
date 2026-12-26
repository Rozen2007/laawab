# Laawab

*Bawaal, backwards. Your build was a bawaal. Make it laawab.*

**No two products are the same. Why do their posts look the same?**

Laawab turns what happened while you were building into a post that could only be yours. You say what you made and what went wrong. The post takes its shape from that moment, not from a template.

Built for the Sarvam Year-End Hackathon, for the Post More Online track.

> **Where it stands, 26 December 2026.** The first version works: it performs your build story as a short comedy, and drafts your posts. The new version, where every post gets its own design, is being tested and is not in this code yet. Below, solid boxes work today and dashed boxes are planned.

## How you use it

```mermaid
flowchart TD
    A["Say what you built and what happened<br/>talk in your language, or type"] --> B["Add your GitHub commits<br/>if you want"]
    B --> C["Asks one question<br/>to find the unusual part"]
    C --> D["Three different ideas,<br/>each from your own moment"]
    D --> E{"Too close to an<br/>earlier Laawab post?"}
    E -- "yes, think again" --> D
    E -- no --> F["You pick one"]
    F --> G["Single image"]
    F --> H["Short video with voices"]
    F --> I["Carousel"]
    G --> J["Change it by talking<br/>'make it sadder'"]
    H --> J
    I --> J
    J --> K["Download it, with drafts<br/>for X and LinkedIn"]
    K --> L["You post it yourself"]

    B --> S["Today: a comedy show<br/>performed by your bugs"]
    S --> T["Save as a video<br/>or four pictures"]
    T --> M["Drafts for X and LinkedIn"]
    M --> L

    classDef now fill:#ffc21a,stroke:#2a0a10,color:#2a0a10
    classDef next fill:#ffffff,stroke:#b3172b,color:#2a0a10,stroke-dasharray:6 4
    class A,B,S,T,M,L now
    class C,D,E,F,G,H,I,J,K next
```

Yellow works today. Dashed is planned, in this order: single image, video with voices, carousel, then a series of posts if there is time.

## How it is built

```mermaid
flowchart LR
    subgraph browser["Your browser"]
        UI["Page: story, commits, drafts<br/>app.js"]
        MIC["Microphone to WAV<br/>recorder.js"]
        STAGE["Stage: draws the show, plays the voices,<br/>saves video and pictures<br/>stage.js"]
        LS[("localStorage<br/>keys to take your shows down")]
        FRAME["Locked frame that shows<br/>AI-made designs, no scripts"]
    end
    subgraph server["Node 22 server, no packages"]
        API["API, input checks, daily limits<br/>server.js"]
        WRITER["Prompts, and rules for what<br/>may go on stage<br/>writer.js"]
        SARV["Sarvam calls<br/>sarvam.js"]
        GH["Commit reader<br/>github.js"]
        MEM[("Memory<br/>unshared shows, about 2 hours")]
        DESIGN["Designer: ideas, similarity check,<br/>makes and checks each picture"]
    end
    subgraph sarvam["Sarvam AI"]
        STT["Saaras v4<br/>speech to text"]
        LLM["Token Factory<br/>GLM 5.3 Flash, DeepSeek V4.1 Flash, Gemma 4"]
        TTS["Bulbul v3<br/>text to speech"]
    end
    DISK[("Disk<br/>only shows hung in the hall<br/>store.js")]
    PAST[("Short descriptions<br/>of past designs")]
    HUB["GitHub API<br/>public commits"]

    MIC --> UI
    UI --> API
    UI --> STAGE
    UI --> LS
    API --> WRITER --> SARV
    API --> SARV
    API --> GH --> HUB
    API --> MEM
    API --> DISK
    SARV --> STT
    SARV --> LLM
    SARV --> TTS
    API -.-> DESIGN
    DESIGN -.-> SARV
    DESIGN -.-> PAST
    API -.-> FRAME

    classDef now fill:#ffc21a,stroke:#2a0a10,color:#2a0a10
    classDef next fill:#ffffff,stroke:#b3172b,color:#2a0a10,stroke-dasharray:6 4
    class UI,MIC,STAGE,LS,API,WRITER,SARV,GH,MEM,STT,LLM,TTS,DISK,HUB now
    class FRAME,DESIGN,PAST next
```

The Sarvam key stays on the server and is never sent to the browser.

## What works today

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

Without a key you can still hang your card and watch a silent sample.

## Privacy

Your card, recording, story, commits and sample posts go to Sarvam's models to make the show. A finished show stays in the server's memory for about two hours, so you can hang it. Nothing is saved to disk unless you hang it. Then the card picture, title, name, track, captions and voices are kept, and anyone can see them. The browser that hung it can take it down, which deletes the files. `ADMIN_KEY` can take down any show.

## What has been checked

Scripts, post drafts, speech to text and voices have been run against the real Sarvam API, with a script and a voice in all 11 languages. Nobody has checked yet how natural each language sounds. A show takes about 15 to 35 seconds to write and voice. The browser tests use a stand-in for Sarvam. Still to check: real Studio cards, real GitHub repos and phones. Scripts can still slip in a detail you never mentioned, so watch the show before you post it.
