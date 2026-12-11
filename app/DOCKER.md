# Running DocPrep with Docker

One image holds the backend and the built frontend; UI and API share one port. The model server (Lemonade) runs on the host, not in Docker.

## On the AMD laptop (Ubuntu)

```
git clone https://github.com/dr-nero/docprep.git && cd docprep/app
docker compose up --build -d          # first build needs internet
curl localhost:8000/api/health        # does the model server answer, and which model is used
```

Open http://localhost:8000.

- **No model yet:** `docker compose --profile stub up --build` adds a stand-in model with canned answers on port 13305.
- **Scripted demo without any model:** http://localhost:8000/?provider=mock
- **From a phone on the same network:** `HOST=0.0.0.0 docker compose up -d`, then open `http://<laptop-ip>:8000`.
- **Settings** go in front of the command or into `app/.env`, e.g. `DOCPREP_MODEL=<name from lemonade list>`. All variables: `backend/README.md`.
- **Logs and stop:** `docker compose logs -f`, `docker compose down`.

`compose.yaml` uses host networking so the container reaches Lemonade on `localhost:13305` as it is. That works on Linux only.

## On macOS or Windows (Docker Desktop)

```
docker build -t docprep .
docker run --rm -p 8000:8000 -e DOCPREP_LLM_BASE_URL=http://host.docker.internal:13305/api/v1 docprep
```

## Without internet on the laptop

Build for the laptop's processor on another machine and carry the file over:

```
docker buildx build --platform linux/amd64 -t docprep:latest --load .
docker save docprep:latest | gzip > docprep-amd64.tar.gz
# on the laptop:
docker load < docprep-amd64.tar.gz && docker compose up -d
```

## Checked

Built on an Apple-silicon Mac (650 MB image) and run with the stand-in model in a second container: health check, UI, chat stream, PDF upload, Talk Sheet and wipe worked in headless Chrome. Not checked: the build and host networking on the Ubuntu laptop, and a real model.
