import { SpotifyApi, type Track } from '@spotify/web-api-ts-sdk';

// Recupera le credenziali dalle variabili d'ambiente
const clientId = import.meta.env.SPOTIFY_API_KEY;
const clientSecret = import.meta.env.SPOTIFY_SECRET;

// Verifica che le credenziali siano state caricate
if (!clientId || !clientSecret) {
  console.error("ERRORE: Le variabili d'ambiente SPOTIFY_CLIENT_ID e SPOTIFY_CLIENT_SECRET non sono impostate.");
  console.error("Assicurati di aver creato un file .env con le tue credenziali Spotify Developer.");
  process.exit(1);
}

// Inizializza l'SDK di Spotify usando il Client Credentials Flow
// Questo gestirà automaticamente l'ottenimento e il refresh del token di accesso
const spotify = SpotifyApi.withClientCredentials(
  clientId,
  clientSecret
);

export async function searchSpotifySong(songTitle: string) {
  try {
    // Esegue una ricerca per 'track' (brano)
    // Il limite è 1 per ottenere solo il risultato più rilevante
    const response = await spotify.search(songTitle, ['track'], "IT", 1);
    console.table(response.tracks.items.map(item => ({
      title: item.name,
      artista: item.artists.map(art => art.name).join(", "),
      url: item.external_urls.spotify
    })))

    if (response.tracks.items.length > 0) {
      const firstTrack = response.tracks.items[0] as Track;

      // Estrai i nomi degli artisti
      const artists = firstTrack.artists.map(artist => artist.name).join(', ');

      return {
        title: firstTrack.name,
        artists: artists,
        album: firstTrack.album.name,
        releaseDate: firstTrack.album.release_date,
        url: firstTrack.external_urls.spotify,
        id: firstTrack.id // L'ID univoco del brano su Spotify
      };
    } else {
      console.log(`Nessun brano trovato su Spotify per "${songTitle}"`);
      return null;
    }
  } catch (error) {
    console.error(`Errore durante la ricerca su Spotify per "${songTitle}"`);
    return null;
  }
}
