# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Portfolio terminal

Visitors can browse the portfolio without signing in. Only the terminal requires a Gmail code. Read the visitor notice at /privacy/. The profile in `src/data/profile.json` is public. Never add secrets or private details.

Production uses these Vercel server variables. Never put keys in VITE_ variables or commit an environment file.

- Descope User Auth supplies DESCOPE_PROJECT_ID and optionally NEXT_PUBLIC_DESCOPE_BASE_URL. Enable six-digit email OTP. Set expiry to five minutes or longer. The server caps challenges at five minutes.
- Upstash Redis supplies KV_REST_API_URL and KV_REST_API_TOKEN. Use a dedicated non-evicting store. Sessions and counters expire at midnight India time.
- TERMINAL_SECRET is an independent random secret of at least 32 bytes used to key the email, session and network hashes. Rotation invalidates current sessions and usage identifiers.
- NVIDIA_API_KEY enables hosted answers. NVIDIA_MODEL optionally overrides the default model in api/ask.js.

The server enforces five accepted questions per normalized Gmail address per IST date. New chats, multiple devices and repeat verification share the same usage. /clear and /help are free. The portfolio never saves transcripts in Redis. The browser sends the current question, topic hints and up to three previous replies to the model through the server.

Run `node --test tests/terminal.test.js` with Node 22+ for provider-isolated tests, then `npm run build`. Vite preview serves static assets only. Test real code delivery in a configured HTTPS deployment. No test codes are accepted by the application.

For deletion requests, verify the requester controls the Gmail address. Delete the corresponding Descope user from this project and confirm completion to the requester. Session and rate-limit records have separate expiry times described in the privacy notice.
