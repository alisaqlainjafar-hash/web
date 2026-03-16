const { getStore } = require('@netlify/blobs');
const { verifyToken, getToken } = require('./_auth');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json',
};

function getBlobStore(name) {
  return getStore({
    name,
    consistency: 'strong',
    siteID: process.env.NETLIFY_SITE_ID,
    token: process.env.NETLIFY_TOKEN,
  });
}

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const token = getToken(event);
  if (!verifyToken(token)) {
    return { statusCode: 401, headers: corsHeaders, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  try {
    const { id, submissionsOpen } = JSON.parse(event.body || '{}');
    if (!id || typeof submissionsOpen === 'undefined') {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ error: 'id and submissionsOpen are required' }) };
    }

    const store = getBlobStore('assignments');
    const existing = await store.get(id, { type: 'json' }).catch(() => null);
    if (!existing) {
      return { statusCode: 404, headers: corsHeaders, body: JSON.stringify({ error: 'Assignment not found' }) };
    }

    const updated = {
      ...existing,
      submissionsOpen: !!submissionsOpen,
    };

    await store.setJSON(id, updated);

    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ success: true, assignment: updated }) };
  } catch (e) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ error: e.message }) };
  }
};

