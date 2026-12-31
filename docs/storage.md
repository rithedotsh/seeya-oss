# Photo and video storage

Every file guests and hosts upload (album photos and videos, invite cover photos, baby game
photos) goes through `lib/storage.ts`, which has three drivers. Files are always private:
the app checks who is asking and streams the file itself, with Range support so videos seek.

| Driver | Pick it when | Settings |
|---|---|---|
| `local` (default) | One server with a disk, the usual Docker setup | `STORAGE_DIR` (Docker: `/data/album`, on the `uploads` volume) |
| `s3` | You want files off the server: AWS S3, Cloudflare R2, MinIO, Backblaze B2 | `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_ENDPOINT` |
| `blob` | You deploy on Vercel | `BLOB_READ_WRITE_TOKEN` |

Leave `STORAGE_DRIVER` empty to choose automatically (blob, then s3, then local), or set it to
force one.

## Local disk

Uploads stream straight to disk, so a big video never has to fit in memory. Back up the
folder (or the Docker `uploads` volume) along with the database.

## S3-compatible

Browsers upload album files straight to the bucket with short-lived signed URLs, so big
videos don't pass through your server. That needs one CORS rule on the bucket. Replace the
origin with your `SITE_URL`:

```json
[
  {
    "AllowedOrigins": ["https://party.example.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 3600
  }
]
```

Examples:

- **Cloudflare R2:** `S3_ENDPOINT=https://<account id>.r2.cloudflarestorage.com`, `S3_REGION=auto`
- **MinIO:** `S3_ENDPOINT=http://minio:9000`, `S3_REGION=us-east-1`
- **AWS:** leave `S3_ENDPOINT` empty and set `S3_REGION`, for example `eu-west-1`

Keep the bucket private (no public access). The app only needs to read, write and delete
objects in it.

## Moving between drivers

Each file is stored under the same path in every driver (for example
`album/<album id>/<random>/original.jpg`). To move, copy the files across keeping their paths
(for local disk, the path is relative to `STORAGE_DIR`; `rclone copy` works for all three),
then change the settings and restart.
