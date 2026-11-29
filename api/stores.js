const API = 'http://apis.data.go.kr/B553077/api/open/sdsc2/storeListInRadius';
const MAX_PAGES = 5;

async function fetchPage(key, lat, lng, radius, pageNo) {
  const sk = key.includes('%') ? key : encodeURIComponent(key);
  const url = `${API}?serviceKey=${sk}&pageNo=${pageNo}&numOfRows=1000&radius=${radius}&cx=${lng}&cy=${lat}&type=json`;
  const text = await (await fetch(url)).text();
  let j;
  try { j = JSON.parse(text); } catch { throw new Error('API 응답 오류: ' + text.slice(0, 200)); }
  const code = j?.header?.resultCode;
  if (code && code !== '00') throw new Error(`API 오류 ${code}: ${j.header.resultMsg}`);
  const body = j.body || {};
  let items = body.items || [];
  if (!Array.isArray(items)) items = [items];
  return { items, total: Number(body.totalCount || 0) };
}

module.exports = async (req, res) => {
  try {
    const key = process.env.DATA_GO_KR_KEY;
    if (!key) return res.status(500).json({ error: '서버에 DATA_GO_KR_KEY 환경변수가 없습니다.' });
    const lat = parseFloat(req.query.lat), lng = parseFloat(req.query.lng);
    const radius = Math.min(Math.max(parseInt(req.query.radius || '500', 10), 50), 2000);
    if (!isFinite(lat) || !isFinite(lng)) return res.status(400).json({ error: 'lat, lng가 필요합니다.' });

    const first = await fetchPage(key, lat, lng, radius, 1);
    let all = first.items;
    const pages = Math.min(Math.ceil(first.total / 1000), MAX_PAGES);
    for (let p = 2; p <= pages; p++) all = all.concat((await fetchPage(key, lat, lng, radius, p)).items);

    const stores = all.map((s) => ({
      name: s.bizesNm, branch: s.brchNm,
      large: s.indsLclsNm || '기타', mid: s.indsMclsNm, small: s.indsSclsNm,
      lat: Number(s.lat), lng: Number(s.lon), addr: s.rdnmAdr || s.lnoAdr,
    })).filter((s) => isFinite(s.lat) && isFinite(s.lng));

    res.status(200).json({ total: first.total, returned: stores.length, truncated: first.total > stores.length, stores });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
