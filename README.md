# Laawab

**Your build was a bawaal. Make it laawab.**

Your build is a series. Laawab writes the next episode.

**[Try it live](https://laawab.onrender.com/)**. Press "See a finished one" to look at a whole run without typing or waiting.

[![The demo: an alarm app wakes the whole bus except its maker, and Laawab turns that into posts, a film and a series. Click to watch it with sound](docs/demo.gif)](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@59a862dd3d74d4aff9f07ab923d60aec9068a8c0/docs/demo.mp4)

**[▶ Watch the demo with sound](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@59a862dd3d74d4aff9f07ab923d60aec9068a8c0/docs/demo.mp4)**, 83 seconds: one story, and what Laawab makes of it. The bus alarm is an example story, and the posts, films and captions are what Laawab really made from it. The waiting is cut.

| What Laawab does | What’s new in it |
|---|---|
| [![Product video, 30 seconds. Click to watch it with sound](docs/product.gif)](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/product.mp4) | [![What’s new, 30 seconds: two languages on one post, a recap, dubbing. Click to watch it with sound](docs/whats-new.gif)](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/whats-new.mp4) |
| **[▶ Watch, 30 seconds](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/product.mp4)** | **[▶ Watch, 30 seconds](https://cdn.jsdelivr.net/gh/Rozen2007/laawab@bcb9c9d693f2606f5919b25f5560a71934cc10aa/docs/whats-new.mp4)** |

The videos open and play in your browser.

## Try it in two minutes

1. Open [laawab.onrender.com](https://laawab.onrender.com/) and press **See a finished one**. You get a whole finished run: three posts, the film, its Tamil dub, the carousel, the recap and posts in two languages. It costs nothing and needs no typing.
2. Now make your own. Say or type one thing that happened today, press **Next**, and answer the one question.
3. Pick a post and tell it what to change, such as "make it blue".
4. Press **Post on X**. X opens with your caption, and the picture is ready to paste. Nothing goes out until you press Post there.
5. Press **Make the film** and listen.
6. Under **Promise the next episode**, say what you will do next. Then reload the page: it asks how it went.

## What it is for

You want to post more about what you build. You sit down, and it comes out as "excited to share". So you post once, and then never again.

With Laawab you say what happened today, the way you would tell a friend, in your own language. It comes back as a designed post, a short film or a carousel, with captions for X and LinkedIn that sound like you. Use it **to track your progress**, a step at a time, or **when you find a bug**. Tomorrow it shows you your last post and asks what happened since, so your build turns into a series.

![Six posts Laawab made](docs/posts.jpg)

## A resolution you can keep

"Post more online" fails like every resolution does: the first post is easy, and nobody asks for the second. So a post in Laawab can end on a promise.

1. **Say what you will do next.** It becomes the last line of your captions and a second picture, "Next episode", in the type and colours of your post. A calendar file reminds you tomorrow.
2. **Come back and answer.** "You promised: move the alarm into my earphones. How did it go?" I did it, not yet, or it went wrong. Each answer is the start of your next post.
3. **See your week.** Pick a resolution, from one post a week to one a day. Laawab shows how many you have made and how many promises you kept.

## What is different

- **No templates.** Post writers give everybody the same card with other words. Here the idea comes from what happened to you, and the layout from the idea. A list of what others have posted keeps the next one from looking alike.
- **It doesn't make things up for you.** Every caption is read by two checkers against what you said. Sarvam Prism gives each sentence a probability, and what you never said is taken out or shown to you. In [our test](docs/how-it-works.md#does-it-catch-what-you-never-said) it found **115 of 120 false sentences**.
- **The words are the film.** There is no stock footage and no drawn pictures. The words are counted, struck out and shoved off the page in time with the voice, and the last frame is your post.
- **It remembers, but not on a server.** Your series stays in your own browser. It asks what happened since, and turns your last posts into a "Previously on..." film.
- **It costs less than a third of what it did.** Three posts went from ₹3.4 in credits to between ₹0.6 and ₹1. [How](docs/how-it-works.md#what-it-costs).

The name is *bawaal*, which means chaos, read backwards. Built for the Sarvam Year-End Hackathon, for the Post More Online track.

## What you can make

| | |
|---|---|
| **A post** | Tell it what happened, answer one question, and pick from three designs. Change it by talking: "make it blue". |
| **A conversation** | Tell it by talking, and Laawab asks its question out loud. You answer the same way. |
| **A short film** | A voice tells the story and the words act it out. English, Hindi and nine more languages. |
| **A dub** | The same film in another language, in the same voice. |
| **A carousel** | Three to five slides, if your story has steps. Saved as a PDF for LinkedIn or as pictures for X. |
| **Captions** | For X and LinkedIn, in the way you talk, checked against what you said. |
| **Quick share** | One tap opens X or LinkedIn with your caption in it and hands you the picture. On a phone it opens the share menu. You press Post yourself. |
| **Two languages** | One line in Hindi, Tamil, Bengali or seven more, and one in English. |
| **A promise** | The end of your post says what comes next, and Laawab asks you about it when you come back. |
| **A recap** | "Previously on...": your last posts as one short film. |

![The same story as three posts: Hindi against English, Bengali against English, Tamil against English](docs/languages.jpg)

## Built with Sarvam AI

Every model in Laawab runs on Sarvam AI. No other AI provider is used.

| Sarvam product | What it does in Laawab | Code | Run with the real API |
|---|---|---|---|
| **Saaras v4**, speech to text | You tell your story, answer the question and ask for changes by talking, in your own mix of languages | `sarvam.js`, `listen` | Yes |
| **Bulbul v3**, text to speech | Speaks the films, and asks you its question out loud, in English, Hindi and nine more Indian languages | `sarvam.js`, `speak`, `aloud.js` | Yes |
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
    J --> K["One tap opens X or LinkedIn<br/>with your caption and picture"]
    K --> L["You post it yourself"]
    L -. "tomorrow: what happened since?" .-> A

    classDef now fill:#ffc21a,stroke:#2a0a10,color:#2a0a10
    class A,B,C,D,E,F,G,H,I,J,K,L,T now
```

## Set it up

You need Node 22 and a [Sarvam key](https://indus.sarvam.ai/key-management). There are no packages to install.

```bash
git clone https://github.com/Rozen2007/laawab && cd laawab
cp .env.example .env              # put your key after SARVAM_API_KEY=
node --env-file=.env server.js    # then open http://localhost:3000
npm test                          # uses a stand-in for Sarvam, no key needed
```

Without a key the page opens and shows the finished example, but it can't make posts.

To put your own copy online, [deploy it on Render](https://render.com/deploy?repo=https://github.com/Rozen2007/laawab) and paste your key when their page asks.

## Good to know

- **Read every word before you post.** Laawab checks its own writing, but a wrong word can still slip in.
- **Privacy.** What you add goes to Sarvam's models. Laawab's server keeps none of your story, and your series stays in your own browser. [More on privacy](docs/how-it-works.md#privacy)
- **Not checked yet.** No native reader has checked the Indian language posts, and it has not been tried on real phones. [What has been checked](docs/how-it-works.md#what-has-been-checked)

**[How it works](docs/how-it-works.md)** has the rest: the infrastructure, how each part is made, and what it costs.
