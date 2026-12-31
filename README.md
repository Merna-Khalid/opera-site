# OPERA Interactive Companion Site

Interactive Next.js monograph accompanying **Position as Structure: Scaling Attention-Free, Position-Encoding-Free Language Models via Dyadic Fenwick Trees and Associative Fast-Weight Memory** by Merna Hafez.

- **Preprint PDF (Zenodo):** https://doi.org/10.5281/zenodo.25514622
- **Code, Triton Kernels & Notebooks:** https://github.com/Merna-Khalid/OPERA-LM
- **Author ORCID:** https://orcid.org/0009-0001-8955-8734

## Local Development

```bash
npm install
npm run dev
```

## Static Build

```bash
# Root build (localhost or *.github.io user/org site)
npm run build

# Project subpath build (e.g. https://<user>.github.io/<repo>/)
NEXT_PUBLIC_BASE_PATH=/opera-site npm run build
```

Pushing to `main` automatically builds and deploys `./out` via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), detecting whether the repository is a root `*.github.io` site or a project subpath.
