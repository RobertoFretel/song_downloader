import * as z from "zod"
import express from "express"
import { ZodError } from "zod/v4"
import { getYoutubeVideo } from "./workers/youtube.worker"
import { searchSpotifySong } from "./workers/spotify.worker"

const app = express()
const urlSchema = z.object({
  url: z.string().url("Non hai inviato un url valido")
})

const youtube = import.meta.env.YOUTUBE_API
const client = import.meta.env.SPOTIFY_API_KEY
const secret = import.meta.env.SPOTIFY_SECRET

if (!youtube || !client || !secret) {
  throw new Error("Non ci sono le chiavii")
}

app.use(express.json())
app.post("/video", async (req, res) => {
  const body = req.body
  try {
    const { url } = urlSchema.parse(body)
    console.log("Lavorando su: ", url)
    const { titolo, ok } = await getYoutubeVideo(url)
    if (ok) {
      console.log(titolo)
      const song_url = await searchSpotifySong(titolo)
      if (!song_url) {
        res.send("Non ho trovato la canzone su spotify")
      } else {
        res.send(`Scaricando ${song_url.title} - ${song_url.artists}`)
        try {
          const proc = Bun.spawn(
            [
              "./spotdl", "--client-id", client, "--client-secret", secret, "--bitrate", "128k", "--output",  "/app/music/{artist} - {title}.{output-ext}", "download", song_url.url
            ],
            {
              stdio: ["ignore", "ignore", "ignore"], // nessun output, totalmente in background
              cwd: "/opt/venv/bin/"
            }
          );
        
          // oppure log minimal:
          console.log("spotdl PID:", proc.pid);
        } catch (err) {
          console.error("Errore nello spawn:", err);
        }

      }
    } else {
      res.send("Non è stato trovato nessun video")
    }


  } catch (error) {
    if (error instanceof ZodError) {
      const errori = error.issues.map(issue => ({
        message: issue.message
      }))

      console.table(errori)
      res.send("Non hai inviato un url valido")
    }
  }
})

app.listen(3000, () => {
  console.log("Server partito")
})