import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  mkdirSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import {
  labEntryPath,
  labPageEntries,
  labGallery,
  customLabPageModels,
  bundledLabName,
  geometryExample,
} from "../src/labExperiments.ts";
const model = {
  id: "a",
  name: "Model",
  category: "CGI",
  description: "Render",
  visible: true,
  url: "/model.glb",
  poster: "/poster.webp",
};
const media = {
  id: "node-study",
  name: "Node study",
  kind: "nodes",
  description: "<script>untrusted</script>",
  category: "Motion",
  graph: geometryExample("wave"),
  visible: true,
  image: "/output.webp",
  video: "/output.mp4",
  graphImage: "/nodes.webp",
  tools: "Blender",
  notes: "Technical note",
  gallery: "/extra.webp\nhttps://example.com/extra2.webp",
};
test("stable safe paths and separate model/media namespaces", () => {
  for (const id of [
    "my-study",
    "custom:123",
    "bundled:./assets/models/foo/bar.glb",
    "../<script>",
    "සිංහල",
    "x".repeat(500),
  ]) {
    for (const k of ["model", "media"]) assert.match(labEntryPath(k, id), /^\/lab\/[a-z0-9-]+$/);
    assert.notEqual(labEntryPath("model", id), labEntryPath("media", id));
  }
  assert.notEqual(labEntryPath("media", "a"), labEntryPath("media", "b"));
  assert.equal(
    labPageEntries([], [media])[0].path,
    labPageEntries([], [{ ...media, name: "Renamed" }])[0].path,
  );
});
test("published entry selection and duplicate IDs", () => {
  const models = customLabPageModels([
    model,
    { ...model, id: "draft", visible: false },
    { ...model, id: "bad", url: "javascript:bad" },
    { ...model, id: "a" },
  ]);
  const entries = labPageEntries(models, [
    media,
    { ...media, id: "hidden", visible: false },
    { ...media, id: "broken", graph: "", image: "", video: "", graphImage: "" },
    media,
  ]);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].path, labEntryPath("model", "custom:a"));
  assert.equal(entries[1].path, labEntryPath("media", "node-study"));
});
test("model metadata normalization mirrors runtime fallback IDs", () => {
  assert.equal(customLabPageModels([null, { ...model, id: "" }])[0].id, "custom:lab-0");
  assert.equal(bundledLabName("./assets/models/cam.glb"), "Camera");
});
test("gallery normalized and bounded", () => {
  assert.deepEqual(
    labGallery(
      "/a.webp\n/a.webp\n//evil.example/image\njavascript:alert(1)\nhttp://bad.test/a\nhttps://example.com/b.webp",
    ),
    ["/a.webp", "https://example.com/b.webp"],
  );
  assert.equal(
    labGallery(Array.from({ length: 30 }, (_, i) => `/${i}.webp`).join("\n")).length,
    12,
  );
  assert.equal(labPageEntries([], [media])[0].notes, "Technical note");
});
function build(enabled, bundled = true) {
  const dir = mkdtempSync(join(tmpdir(), "lab-seo-"));
  try {
    copyFileSync("index.html", join(dir, "index.html"));
    mkdirSync(join(dir, ".figma/make"), { recursive: true });
    writeFileSync(join(dir, ".figma/make/site.json"), JSON.stringify({ robots: { index: true } }));
    mkdirSync(join(dir, "src/assets/models"), { recursive: true });
    writeFileSync(join(dir, "src/assets/models/cam.glb"), "fixture");
    writeFileSync(
      join(dir, "snapshot.json"),
      JSON.stringify({
        content: {
          seo: {
            siteUrl: "https://example.com",
            title: "Portfolio",
            description: "Portfolio",
            ogImage: "/cover.webp",
          },
          hero: { first: "Test", last: "Artist" },
          works: [],
          sections: [{ id: "playground", show: enabled }],
          labIncludeBundled: bundled,
          labModels: [model, { ...model, id: "draft", name: "PRIVATE_DRAFT", visible: false }],
          labMedia: [media, { ...media, id: "hidden", name: "PRIVATE_MEDIA", visible: false }],
        },
        posts: [],
      }),
    );
    const r = spawnSync(
      process.execPath,
      [
        "--experimental-strip-types",
        join(process.cwd(), "scripts/prerender-seo.mjs"),
        "--snapshot",
        join(dir, "snapshot.json"),
      ],
      { cwd: dir, encoding: "utf8", env: { ...process.env, SEO_OUT_DIR: dir } },
    );
    assert.equal(r.status, 0, r.stderr);
    const read = (p) => readFileSync(join(dir, p), "utf8");
    const file = labEntryPath("media", media.id).slice(1) + ".html",
      modelFile = labEntryPath("model", "custom:a").slice(1) + ".html",
      bundledFile = labEntryPath("model", "bundled:./assets/models/cam.glb").slice(1) + ".html";
    const sitemap = read("sitemap.xml");
    for (const path of ["lab.html", file, modelFile, bundledFile])
      assert.equal(existsSync(join(dir, path)), false, path);
    for (const page of [sitemap, read("llms.txt"), read("index.html")]) {
      assert.doesNotMatch(page, /\/lab(?:\/|["<\s])|PRIVATE_MEDIA|PRIVATE_DRAFT|untrusted/);
    }
    assert.match(sitemap, /\/contact</);
    assert.ok(!sitemap.includes(labEntryPath("media", "hidden")));
    assert.ok(!sitemap.includes(labEntryPath("model", "custom:draft")));
    assert.ok(!read("index.html").includes("PRIVATE_MEDIA"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
test("old enabled lab settings do not restore removed pages", () => build(true));
test("disabled lab excluded from static HTML and sitemap", () => build(false));
test("lab remains unpublished without bundled models", () => build(true, false));
