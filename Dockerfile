# Usa l'immagine ufficiale di Bun come base
FROM oven/bun:latest

# Imposta la directory di lavoro all'interno del container
WORKDIR /app

# Copia i file di configurazione e le dipendenze per installare Bun packages
# Questo sfrutta la cache di Docker: se questi file non cambiano, i passaggi successivi non vengono rieseguiti
COPY package.json bun.lock tsconfig.json ./

# Installa le dipendenze di Bun
RUN bun install --frozen-lockfile

# Installa solo ffmpeg
# --no-install-recommends per ridurre la dimensione dell'immagine
# && rm -rf /var/lib/apt/lists/* per pulire la cache APT
RUN apt update && \
    apt install -y ffmpeg python3 python3-pip python3.11-venv --no-install-recommends && \
    rm -rf /var/lib/apt/lists/*

# Crea la directory 'music' e copia l'eseguibile spotdl al suo interno
# Assicurati che l'eseguibile sia nella tua cartella 'music' locale prima di costruire l'immagine
RUN mkdir -p /app/music
# COPY music/spotdl /app/spotdl



# Crea un ambiente virtuale per Python
ENV VIRTUAL_ENV=/opt/venv
RUN python3 -m venv $VIRTUAL_ENV

# Attiva l'ambiente virtuale e installa spotdl al suo interno
# Usiamo il pip specifico dell'ambiente virtuale
RUN /bin/bash -c "source $VIRTUAL_ENV/bin/activate && pip install spotdl"



# Rendi l'eseguibile spotdl effettivamente eseguibile
# RUN chmod +x /app/spotdl

# Copia il resto del codice sorgente dell'applicazione
COPY . .

# Espone la porta su cui l'applicazione ascolterà
EXPOSE 3000

# Comando per avviare l'applicazione Bun
CMD ["bun", "run", "server.ts"]