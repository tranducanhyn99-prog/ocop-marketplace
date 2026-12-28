import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { resetDemoFiles, demoDocument } from '../scripts/demo-p0-files';

let root: string;
afterEach(async () => { if (root) await rm(root, { recursive: true, force: true }); });
describe('demo private files', () => {
  it('restores the managed document repeatedly without touching other files', async () => {
    root = await mkdtemp(join(tmpdir(), 'mv-files-'));
    await mkdir(join(root, '.mv-private', 'files'), { recursive: true });
    await writeFile(join(root, '.mv-private', 'files', 'unrelated'), 'keep');
    await resetDemoFiles(root);
    await rm(join(root, '.mv-private', 'files', demoDocument.key));
    await resetDemoFiles(root);
    await resetDemoFiles(root);
    expect(await readFile(join(root, '.mv-private', 'files', demoDocument.key), 'utf8')).toBe(demoDocument.content);
    expect(await readFile(join(root, '.mv-private', 'files', 'unrelated'), 'utf8')).toBe('keep');
  });
  it('rejects a symlinked directory or document and never overwrites its target', async () => {
    root = await mkdtemp(join(tmpdir(), 'mv-files-'));
    const outside = join(root, 'outside');
    await mkdir(outside);
    await symlink(outside, join(root, '.mv-private'));
    await expect(resetDemoFiles(root)).rejects.toThrow();
    await rm(join(root, '.mv-private'));
    await mkdir(join(root, '.mv-private', 'files'), { recursive: true });
    const target = join(outside, 'target');
    await writeFile(target, 'keep');
    await symlink(target, join(root, '.mv-private', 'files', demoDocument.key));
    await expect(resetDemoFiles(root)).rejects.toThrow();
    expect(await readFile(target, 'utf8')).toBe('keep');
  });
  it('refuses to overwrite an unrecognized existing document', async () => {
    root = await mkdtemp(join(tmpdir(), 'mv-files-'));
    await mkdir(join(root, '.mv-private', 'files'), { recursive: true });
    await writeFile(join(root, '.mv-private', 'files', demoDocument.key), 'keep');
    await expect(resetDemoFiles(root)).rejects.toThrow();
    expect(await readFile(join(root, '.mv-private', 'files', demoDocument.key), 'utf8')).toBe('keep');
  });
});
