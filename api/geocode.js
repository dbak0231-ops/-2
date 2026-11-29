module.exports = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.status(400).json({ error: '주소를 입력해주세요.' });
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&accept-language=ko&q=${encodeURIComponent(q)}`;
    const r = await fetch(url, { headers: { 'User-Agent': 'sangga-map/1.0' } });
    const j = await r.json();
    if (!j.length) return res.status(404).json({ error: '주소를 찾지 못했습니다. 더 구체적으로 입력하거나 지도를 클릭해보세요.' });
    res.status(200).json({ lat: Number(j[0].lat), lng: Number(j[0].lon), label: j[0].display_name });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};
