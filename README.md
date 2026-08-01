# ft_transcendence

## Local PostgreSQL

1. Copy the database environment template and choose a local password:

   ```sh
   cp .env.example .env
   ```

2. Start PostgreSQL:

   ```sh
   docker compose up -d postgres
   ```

3. Check that it is ready:

   ```sh
   docker compose ps
   ```

The database is available at `localhost:5432` by default and its data is persisted in the `postgres_data` Docker volume. To remove the database and all local data, run:

```sh
docker compose down -v
```

## GitHub OAuth preparation

1. Create an OAuth App at [GitHub Developer Settings](https://github.com/settings/developers).
2. Use `http://localhost:3001/auth/github/callback` as the Authorization callback URL.
3. Copy the API template:

   ```sh
   cp apps/api/.env.example apps/api/.env
   ```

4. Fill in `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Keep these values private.

The Nest application will implement the OAuth endpoints after the database and auth models are added.
