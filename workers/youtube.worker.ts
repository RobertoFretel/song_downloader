import { google as googleApi } from 'googleapis'; // Alias per evitare conflitti con @ai-sdk/google
import { google as googleModels,  } from '@ai-sdk/google';
import { generateObject } from 'ai';
import z from 'zod';

// **IMPORTANTE: Sostituisci con la tua chiave API di YouTube**
// È meglio usare variabili d'ambiente per le chiavi API: process.env.YOUTUBE_API_KEY
const YOUTUBE_API_KEY = import.meta.env.YOUTUBE_API; 

if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'LA_TUA_CHIAVE_API_DI_YOUTUBE') {
  console.error("ERRORE: Inserisci la tua chiave API di YouTube in YOUTUBE_API_KEY. Ottienila da Google Cloud Console.");
  process.exit(1);
}

// Inizializza il client per l'API di YouTube
const youtube = googleApi.youtube({
  version: 'v3',
  auth: YOUTUBE_API_KEY,
});

// Funzione per estrarre l'ID del video da un URL di YouTube
function getYouTubeVideoId(url: string) {
  const regex = /(?:https?:\/\/)?(?:www\.)?(?:m\.)?(?:youtube\.com|youtu\.be)\/(?:watch\?v=|embed\/|v\/|)([\w-]{11})(?:\S+)?/
  const match = url.match(regex)
  return match ? match[1] : null
}

async function getAiSearch (titolo: string, descrizione: string, canale: string) {
  const { object } = await generateObject({
    model: googleModels("gemini-2.5-flash"),
    schema: z.object({
      ricerca: z.string()
    }),
    prompt: `
      Questi sono il titolo, la descrizione e il nome del canale di una canzone caricata su youtube, rispondimi con quella che credi la migliore ricerca canzone - artista da fare su spotify per trovare la canzone
      ${titolo}, ${descrizione}, ${canale}
      `
  })

  console.log(">>>", object.ricerca)
  return object.ricerca
}

export async function getYoutubeVideo(videoUrl: string) {
  const videoId = getYouTubeVideoId(videoUrl);

  if (!videoId) {
    console.error(`Impossibile estrarre l'ID del video dall'URL: ${videoUrl}`);
    return { titolo: "N/A", isCanzone: false, errore: "ID video non valido" };
  }

  try {
    // 1. Recupera le informazioni del video da YouTube Data API
    const youtubeRes = await youtube.videos.list({
      part: ['snippet'],
      id: [videoId],
      maxResults: 1,
    });

    const videoSnippet = youtubeRes.data.items?.at(0)?.snippet;

    if (videoSnippet) {
      const videoTitle = videoSnippet.title || "";
      const videoDescription = videoSnippet.description || ""
      const videoChannel = videoSnippet.channelTitle || ""
      const ricerca = await getAiSearch(videoTitle, videoDescription, videoChannel)

      return { titolo: ricerca, ok: true }
    } else {
      console.warn(`Nessun video trovato con l'ID: ${videoId}`);
      return { titolo: "N/A", ok: false, errore: "Video non trovato su YouTube" };
    }

  } catch (error) {
    console.error("Errore nel recupero delle informazioni da YouTube API:");
    return { titolo: "N/A", ok: false, errore: `Errore API YouTube` };
  }
}