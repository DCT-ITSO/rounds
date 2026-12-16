# Installation

## Staff and administrators

Open [Rounds](https://dct-itso.github.io/rounds/) and sign in with your assigned account. For Android, use the hosted site until school IT provides an approved build. Report access problems to school IT.

## Development workspace

1. Clone the authorized repository. Install Node.js 22.12 or newer and use the repository root as the working directory.
2. Run `npm ci`. Create a local `.env` with `ROUNDS_SUPABASE_URL` and `ROUNDS_SUPABASE_PUBLISHABLE_KEY` for the intended test project. Keep privileged credentials out of client builds.
3. Run `npm test`, then `npm start` for Electron or `npm run web:build` for the static browser bundle.
4. Verify sign-in, the expected role, and a known test room. The legacy JSON server is a separate prototype.

See [database setup](DATABASE_SETUP.md), [Android build](ANDROID_BUILD.md) and [deployment](DEPLOYMENT.md).
