# Laawab

*Bawaal, backwards. Your build was a bawaal. Make it laawab.*

**Hang up your hackathon card, tell your story, and your bugs perform it.**

Built for the Sarvam Year-End Hackathon, for the Post More Online track.

![A card on stage with The Bug and The API Key](docs/stage.png)

1. Drop in the card you made in the hackathon Studio. Its name and track are read off the picture, and you can fix them.
2. Talk about what went wrong, in any language Saaras understands, or type it. Add commits from a public GitHub repo if you like, and untick any you want left out.
3. Your card swings on stage and argues with up to three characters: The Bug, The API Key, The Deadline, The Laptop and The Chai.
4. Save the show as a video or as a four-picture comic, with separate drafts for LinkedIn and X. Paste a few of your old posts and the drafts copy how you write.
5. Get one posting idea for each day until 29 December. You post everything yourself.
6. If you want, hang it in the hall, where other builders can tap your card and watch.

Your photo is never changed or animated. The card moves, not the face.

## Sarvam models

| Model | What it does here | Code |
|---|---|---|
| Gemma 4 (Token Factory) | Reads the name and track printed on the card | `writer.js`, `readCard` |
| Saaras v4 | Turns the spoken story into text | `sarvam.js`, `listen` |
| GLM 5.3 Flash (Token Factory), with DeepSeek V4.1 Flash and Gemma 4 as understudies | Writes the play, the post drafts and the daily ideas | `writer.js`, `writeShow`, `writePosts` |
| Bulbul v3 | Gives each character its own voice, pitch and pace | `sarvam.js`, `speak` |

Code, not the model, decides what reaches the stage: at most three characters, ten short lines, and no unknown roles. The punchline is never cut.

## Run it

Needs Node 22. There is nothing to install.

```bash
cp .env.example .env   # add your key
node --env-file=.env server.js
npm test               # uses a stand-in for Sarvam, no key needed
```

Without a key you can still hang your card and watch a silent sample.

## Privacy

Nothing is saved unless you hang a show. Then the card picture, title, name, track, captions and voices are kept, and anyone can see them. The browser that hung it can take it down, which deletes the files. `ADMIN_KEY` can take down any show.

## What has been checked

Scripts, post drafts, speech to text and voices have been run against the real Sarvam API. A show takes about 15 to 35 seconds to write and voice. The browser tests use a stand-in. Still to check: reading real Studio cards, real GitHub repos, phones, and every language other than Hindi, English and Tamil. Scripts can still slip in a detail you never mentioned, so watch the show before you post it.
