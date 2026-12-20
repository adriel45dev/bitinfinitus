/* ==========================================================================
   mp4fix.js: transforma o MP4 fragmentado do MediaRecorder em um MP4 comum.

   O MediaRecorder grava em blocos (moof + mdat) e deixa o moov sem índice de
   amostras. Players de computador tocam, mas o Instagram (e outros apps)
   recusam. Aqui o arquivo é reorganizado sem recodificar nada:
     ftyp + moov (com stts/ctts/stss/stsc/stsz/stco) + um único mdat
   com o índice no início (equivalente a "ffmpeg -c copy -movflags +faststart").
   Se o arquivo não for fragmentado ou algo inesperado aparecer, devolve o
   original intacto.
   ========================================================================== */
(function (root) {
  "use strict";

  const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "stbl", "moof", "traf", "mvex", "edts", "dinf"]);

  function readBoxes(u8, dv, start, end) {
    const out = [];
    let o = start;
    while (o + 8 <= end) {
      let size = dv.getUint32(o);
      const type = String.fromCharCode(u8[o + 4], u8[o + 5], u8[o + 6], u8[o + 7]);
      let head = 8;
      if (size === 1) { size = Number(dv.getBigUint64(o + 8)); head = 16; }
      else if (size === 0) size = end - o;
      if (size < head || o + size > end) throw new Error("caixa inválida: " + type);
      const box = { type, start: o, end: o + size, body: o + head };
      if (CONTAINERS.has(type)) box.children = readBoxes(u8, dv, o + head, o + size);
      out.push(box);
      o += size;
    }
    return out;
  }
  const find = (boxes, type) => boxes && boxes.find((b) => b.type === type);
  const findAll = (boxes, type) => (boxes ? boxes.filter((b) => b.type === type) : []);

  /* ---------- escrita ---------- */
  function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
  function str4(s) { return [s.charCodeAt(0), s.charCodeAt(1), s.charCodeAt(2), s.charCodeAt(3)]; }
  function concat(parts) {
    let len = 0;
    for (const p of parts) len += p.length;
    const r = new Uint8Array(len);
    let o = 0;
    for (const p of parts) { r.set(p, o); o += p.length; }
    return r;
  }
  function box(type, ...parts) {
    const body = concat(parts.map((p) => (p instanceof Uint8Array ? p : Uint8Array.from(p))));
    return concat([Uint8Array.from([...u32(body.length + 8), ...str4(type)]), body]);
  }
  function fullBox(type, version, flags, ...parts) {
    return box(type, [version, (flags >>> 16) & 255, (flags >>> 8) & 255, flags & 255], ...parts);
  }
  function u32Table(values) {
    const r = new Uint8Array(values.length * 4);
    const dv = new DataView(r.buffer);
    values.forEach((v, i) => dv.setUint32(i * 4, v >>> 0));
    return r;
  }

  /* ---------- leitura dos fragmentos ---------- */
  function parseFragments(u8, dv, top, trex) {
    const tracks = new Map();      // trackId -> { samples: [{dts, dur, size, flags, cto, src}], runs: [] }
    const runs = [];               // na ordem do arquivo: { trackId, src, len, first, count }
    for (const moof of findAll(top, "moof")) {
      for (const traf of findAll(moof.children, "traf")) {
        const tfhd = find(traf.children, "tfhd");
        if (!tfhd) throw new Error("traf sem tfhd");
        let p = tfhd.body;
        const tfFlags = dv.getUint32(p) & 0xffffff; p += 4;
        const trackId = dv.getUint32(p); p += 4;
        const def = trex.get(trackId) || { dur: 0, size: 0, flags: 0 };
        let base = moof.start;
        if (tfFlags & 0x1) { base = Number(dv.getBigUint64(p)); p += 8; }
        if (tfFlags & 0x2) p += 4;
        let dDur = def.dur, dSize = def.size, dFlags = def.flags;
        if (tfFlags & 0x8) { dDur = dv.getUint32(p); p += 4; }
        if (tfFlags & 0x10) { dSize = dv.getUint32(p); p += 4; }
        if (tfFlags & 0x20) { dFlags = dv.getUint32(p); p += 4; }

        if (!tracks.has(trackId)) tracks.set(trackId, { samples: [], nextDts: 0 });
        const tr = tracks.get(trackId);
        const tfdt = find(traf.children, "tfdt");
        if (tfdt) {
          const v = u8[tfdt.body];
          tr.nextDts = v === 1 ? Number(dv.getBigUint64(tfdt.body + 4)) : dv.getUint32(tfdt.body + 4);
        }

        let dataPos = base;    // sem data_offset, o próximo trun continua onde o anterior parou
        for (const trun of findAll(traf.children, "trun")) {
          let q = trun.body;
          const version = u8[q];
          const fl = dv.getUint32(q) & 0xffffff; q += 4;
          const count = dv.getUint32(q); q += 4;
          if (fl & 0x1) { dataPos = base + dv.getInt32(q); q += 4; }
          let firstFlags = null;
          if (fl & 0x4) { firstFlags = dv.getUint32(q); q += 4; }
          const runStart = dataPos;
          const first = tr.samples.length;
          for (let i = 0; i < count; i++) {
            let dur = dDur, size = dSize, flags = i === 0 && firstFlags !== null ? firstFlags : dFlags, cto = 0;
            if (fl & 0x100) { dur = dv.getUint32(q); q += 4; }
            if (fl & 0x200) { size = dv.getUint32(q); q += 4; }
            if (fl & 0x400) { flags = dv.getUint32(q); q += 4; }
            if (fl & 0x800) { cto = version === 0 ? dv.getUint32(q) : dv.getInt32(q); q += 4; }
            tr.samples.push({ dts: tr.nextDts, dur, size, flags, cto });
            tr.nextDts += dur;
            dataPos += size;
          }
          if (count) runs.push({ trackId, src: runStart, len: dataPos - runStart, first, count });
        }
      }
    }
    return { tracks, runs };
  }

  /* ---------- tabelas da stbl ---------- */
  function buildStbl(stsdBytes, samples, chunks /* [{offset, first, count}] */) {
    const n = samples.length;
    // durações a partir dos tempos de decodificação (o tfdt de cada fragmento manda)
    const deltas = new Array(n);
    for (let i = 0; i < n; i++) {
      const d = i + 1 < n ? samples[i + 1].dts - samples[i].dts : samples[i].dur;
      deltas[i] = Math.max(1, d);
    }
    const stts = [];
    for (const d of deltas) {
      const last = stts[stts.length - 1];
      if (last && last[1] === d) last[0]++; else stts.push([1, d]);
    }
    const parts = [stsdBytes, fullBox("stts", 0, 0, u32(stts.length), u32Table(stts.flat()))];

    if (samples.some((s) => s.cto !== 0)) {
      const ctts = [];
      for (const s of samples) {
        const last = ctts[ctts.length - 1];
        if (last && last[1] === s.cto) last[0]++; else ctts.push([1, s.cto]);
      }
      const neg = ctts.some((e) => e[1] < 0);
      parts.push(fullBox("ctts", neg ? 1 : 0, 0, u32(ctts.length), u32Table(ctts.flat())));
    }

    const sync = [];
    samples.forEach((s, i) => { if (!(s.flags & 0x10000)) sync.push(i + 1); });
    if (sync.length < n) parts.push(fullBox("stss", 0, 0, u32(sync.length), u32Table(sync)));

    const stsc = [];
    chunks.forEach((c, i) => {
      const last = stsc[stsc.length - 1];
      if (!last || last[1] !== c.count) stsc.push([i + 1, c.count, 1]);
    });
    parts.push(fullBox("stsc", 0, 0, u32(stsc.length), u32Table(stsc.flat())));
    parts.push(fullBox("stsz", 0, 0, u32(0), u32(n), u32Table(samples.map((s) => s.size))));
    parts.push(fullBox("stco", 0, 0, u32(chunks.length), u32Table(chunks.map((c) => c.offset))));
    const total = deltas.reduce((a, b) => a + b, 0);
    return { stbl: box("stbl", ...parts), duration: total };
  }

  // copia uma caixa trocando a duração (mvhd, tkhd, mdhd; versões 0 e 1)
  function withDuration(u8, b, duration) {
    const copy = u8.slice(b.start, b.end);
    const dv = new DataView(copy.buffer);
    const h = b.body - b.start;
    const v = copy[h];
    // mvhd/mdhd: creation, modification, timescale, duration | tkhd: creation, modification, track_ID, reserved, duration
    let pos;
    if (b.type === "tkhd") pos = h + 4 + (v === 1 ? 8 + 8 + 4 + 4 : 4 + 4 + 4 + 4);
    else pos = h + 4 + (v === 1 ? 8 + 8 + 4 : 4 + 4 + 4);
    if (v === 1) dv.setBigUint64(pos, BigInt(Math.round(duration))); else dv.setUint32(pos, Math.round(duration) >>> 0);
    return copy;
  }
  const timescaleOf = (dv, u8, b) => dv.getUint32(b.body + 4 + (u8[b.body] === 1 ? 16 : 8));
  const raw = (u8, b) => u8.slice(b.start, b.end);

  /* ---------- montagem ---------- */
  function defragment(buffer) {
    const u8 = new Uint8Array(buffer);
    const dv = new DataView(buffer);
    const top = readBoxes(u8, dv, 0, u8.length);
    const moov = find(top, "moov");
    if (!moov || !find(top, "moof")) return null;       // já é um MP4 comum (ou não é MP4)

    const trex = new Map();
    for (const t of findAll(find(moov.children, "mvex") && find(moov.children, "mvex").children, "trex")) {
      trex.set(dv.getUint32(t.body + 4), {
        dur: dv.getUint32(t.body + 12), size: dv.getUint32(t.body + 16), flags: dv.getUint32(t.body + 20),
      });
    }
    const { tracks, runs } = parseFragments(u8, dv, top, trex);
    if (!runs.length) throw new Error("nenhuma amostra");

    const mvhd = find(moov.children, "mvhd");
    const movieScale = timescaleOf(dv, u8, mvhd);
    const traks = findAll(moov.children, "trak").map((trak) => {
      const tkhd = find(trak.children, "tkhd");
      const id = dv.getUint32(tkhd.body + 4 + (u8[tkhd.body] === 1 ? 16 : 8));
      return { trak, tkhd, id };
    }).filter((t) => tracks.has(t.id) && tracks.get(t.id).samples.length);

    // mdat: os mesmos blocos, na mesma ordem (mantém o áudio intercalado com o vídeo)
    let mdatLen = 0;
    for (const r of runs) { r.dst = mdatLen; mdatLen += r.len; }
    const big = mdatLen + 16 > 0xffffffff;

    // o moov depende dos offsets, que dependem do tamanho do moov: monta duas vezes
    const ftyp = box("ftyp", str4("isom"), u32(512), str4("isom"), str4("iso2"), str4("avc1"), str4("mp41"));
    const build = (mdatStart) => {
      let movieDur = 0;
      const trakBoxes = traks.map(({ trak, tkhd, id }) => {
        const tr = tracks.get(id);
        const chunks = runs.filter((r) => r.trackId === id).map((r) => ({ offset: mdatStart + r.dst, count: r.count }));
        const mdia = find(trak.children, "mdia");
        const mdhd = find(mdia.children, "mdhd");
        const minf = find(mdia.children, "minf");
        const stbl = find(minf.children, "stbl");
        const stsd = find(stbl.children, "stsd");
        const { stbl: newStbl, duration } = buildStbl(raw(u8, stsd), tr.samples, chunks);
        const scale = timescaleOf(dv, u8, mdhd);
        const tkDur = (duration * movieScale) / scale;
        movieDur = Math.max(movieDur, tkDur);
        const minfParts = minf.children.filter((b) => b.type !== "stbl").map((b) => raw(u8, b));
        const mdiaParts = mdia.children.map((b) =>
          b.type === "mdhd" ? withDuration(u8, b, duration) : b.type === "minf" ? box("minf", ...minfParts, newStbl) : raw(u8, b));
        const trakParts = trak.children.filter((b) => b.type !== "edts").map((b) =>
          b.type === "tkhd" ? withDuration(u8, b, tkDur) : b.type === "mdia" ? box("mdia", ...mdiaParts) : raw(u8, b));
        return box("trak", ...trakParts);
      });
      const rest = moov.children.filter((b) => !["mvhd", "trak", "mvex"].includes(b.type)).map((b) => raw(u8, b));
      return box("moov", withDuration(u8, mvhd, movieDur), ...trakBoxes, ...rest);
    };
    const mdatHead = big ? 16 : 8;
    let moovBytes = build(0);
    moovBytes = build(ftyp.length + moovBytes.length + mdatHead);
    if (big) throw new Error("arquivo grande demais para stco");

    const mdat = new Uint8Array(mdatHead + mdatLen);
    new DataView(mdat.buffer).setUint32(0, mdatHead + mdatLen);
    mdat.set(str4("mdat"), 4);
    for (const r of runs) mdat.set(u8.subarray(r.src, r.src + r.len), mdatHead + r.dst);
    return [ftyp, moovBytes, mdat];
  }

  async function fixMp4(blob) {
    try {
      const parts = defragment(await blob.arrayBuffer());
      return parts ? new Blob(parts, { type: "video/mp4" }) : blob;
    } catch (e) {
      console.warn("mp4fix: mantendo o arquivo original:", e);
      return blob;
    }
  }

  root.fixMp4 = fixMp4;
  root.defragmentMp4 = defragment;
})(typeof window !== "undefined" ? window : globalThis);
