import { copyFile, lstat, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const REPOSITORY_ROOT = path.resolve(path.dirname(SCRIPT_PATH), '..');

export const OUTPUT_DIRECTORY = 'dist';

export const PUBLIC_ROOT_FILES = Object.freeze([
  'about.html',
  'contact.html',
  'corrections.html',
  'episodes.html',
  'favicon.ico',
  'index.html',
  'insights.html',
  'news-sitemap.xml',
  'news.html',
  'newsletter.html',
  'privacy.html',
  'robots.txt',
  'sitemap.txt',
  'sitemap.xml',
  'topics.html'
]);

export const PUBLIC_DIRECTORIES = Object.freeze([
  'alerts',
  'assets',
  'episodes',
  'intelligence',
  'local',
  'media',
  'money',
  'news',
  'sponsorships',
  'tools',
  'topics'
]);

export const PUBLIC_PATH_EXCLUSIONS = Object.freeze([
  'news/article-template.html'
]);

const publicRootFiles = new Set(PUBLIC_ROOT_FILES);
const publicPathExclusions = new Set(PUBLIC_PATH_EXCLUSIONS);

export function isPublicRootFile(fileName) {
  return publicRootFiles.has(fileName) || /^insight-[a-z0-9]+(?:-[a-z0-9]+)*\.html$/.test(fileName);
}

async function copyRegularFile(source, destination, label) {
  const metadata = await lstat(source);
  if (!metadata.isFile()) throw new Error(`Public path must be a regular file: ${label}`);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(source, destination);
}

async function copyPublicTree(source, destination, relativeDirectory) {
  const metadata = await lstat(source);
  if (!metadata.isDirectory()) throw new Error(`Public path must be a directory: ${relativeDirectory}`);
  await mkdir(destination, { recursive: true });
  const entries = await readdir(source, { withFileTypes: true });

  for (const entry of entries) {
    const relativePath = path.posix.join(relativeDirectory, entry.name);
    if (publicPathExclusions.has(relativePath)) continue;

    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Public path cannot be a symbolic link: ${relativePath}`);
    if (entry.isDirectory()) {
      await copyPublicTree(sourcePath, destinationPath, relativePath);
    } else if (entry.isFile()) {
      await copyRegularFile(sourcePath, destinationPath, relativePath);
    } else {
      throw new Error(`Unsupported public path type: ${relativePath}`);
    }
  }
}

export async function buildPublicSite({
  repositoryRoot = REPOSITORY_ROOT,
  outputDirectory = path.join(repositoryRoot, OUTPUT_DIRECTORY)
} = {}) {
  const resolvedRoot = path.resolve(repositoryRoot);
  const resolvedOutput = path.resolve(outputDirectory);
  const relativeOutput = path.relative(resolvedRoot, resolvedOutput);
  if (!relativeOutput || relativeOutput === '..' || relativeOutput.startsWith(`..${path.sep}`) || path.isAbsolute(relativeOutput)) {
    throw new Error('Public output must be a child of the repository root');
  }

  await rm(resolvedOutput, { recursive: true, force: true });
  await mkdir(resolvedOutput, { recursive: true });

  for (const fileName of PUBLIC_ROOT_FILES) {
    await copyRegularFile(
      path.join(resolvedRoot, fileName),
      path.join(resolvedOutput, fileName),
      fileName
    );
  }

  const rootEntries = await readdir(resolvedRoot, { withFileTypes: true });
  for (const entry of rootEntries) {
    if (publicRootFiles.has(entry.name) || !isPublicRootFile(entry.name)) continue;
    if (!entry.isFile()) throw new Error(`Public path must be a regular file: ${entry.name}`);
    await copyRegularFile(
      path.join(resolvedRoot, entry.name),
      path.join(resolvedOutput, entry.name),
      entry.name
    );
  }

  for (const directory of PUBLIC_DIRECTORIES) {
    await copyPublicTree(
      path.join(resolvedRoot, directory),
      path.join(resolvedOutput, directory),
      directory
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT_PATH) {
  buildPublicSite().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
