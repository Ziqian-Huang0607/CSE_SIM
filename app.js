/**
 * Cognitive Synthesis Engine v2.0
 * Professional Strategic Operations Planning Tool
 * Production-grade graph analytics for enterprise strategic intelligence
 *
 * Algorithms: Brandes' betweenness, power-iteration eigenvector,
 * dependency chain tracing, coalition detection, vulnerability analysis,
 * resource gap analysis, feasibility scoring, critical path analysis.
 */

// ============================================================================
// 1. STATE MANAGEMENT
// ============================================================================

const state = {
  nodes: [],
  edges: [],
  selectedId: null,
  selectedType: null,
  generatedPlan: null,
  analytics: null,
  operationName: 'Unnamed Operation',
  cy: null
};

// ============================================================================
// 2. CONSTANTS & CONFIGURATION
// ============================================================================

const NODE_COLORS = {
  STAKEHOLDER: '#4a9eff',
  OBJECTIVE:   '#28a745',
  RESOURCE:    '#c9a84c',
  RISK:        '#dc3545',
  ACTION:      '#b07aa1'
};

const NODE_SIZE_ATTR = {
  STAKEHOLDER: 'influence',
  OBJECTIVE:   null,
  RESOURCE:    'availability',
  RISK:        'impact',
  ACTION:      'effort'
};

const EDGE_COLORS = {
  INFLUENCES:   '#c9a84c',
  DEPENDS_ON:   '#f0ad4e',
  CONFLICTS_WITH:'#dc3545',
  ALIGNS_WITH:  '#28a745',
  REQUIRES:     '#b07aa1'
};

const PRIORITY_WEIGHT = { critical: 4, high: 3, medium: 2, low: 1 };

const POSITION_SCORE = { ally: 1.0, neutral: 0.5, adversary: 0.0, unknown: 0.3 };

// ============================================================================
// 3. LOCALSTORAGE / PERSISTENCE
// ============================================================================

function saveState() {
  const data = {
    nodes: state.nodes,
    edges: state.edges,
    operationName: state.operationName
  };
  localStorage.setItem('cse_v2_data', JSON.stringify(data));
  showToast('Operation saved', 'success');
}

function loadState() {
  try {
    const raw = localStorage.getItem('cse_v2_data');
    if (raw) {
      const data = JSON.parse(raw);
      state.nodes = Array.isArray(data.nodes) ? data.nodes : [];
      state.edges = Array.isArray(data.edges) ? data.edges : [];
      state.operationName = data.operationName || 'Unnamed Operation';
      const opNameEl = document.getElementById('op-name');
      if (opNameEl) opNameEl.value = state.operationName;
      refreshGraph();
      populateDropdowns();
      showToast('Operation loaded', 'success');
    }
  } catch (e) {
    showToast('Load failed: ' + e.message, 'error');
  }
}

function clearState() {
  state.nodes = [];
  state.edges = [];
  state.selectedId = null;
  state.selectedType = null;
  state.generatedPlan = null;
  state.analytics = null;
  state.operationName = 'Unnamed Operation';
  const opNameEl = document.getElementById('op-name');
  if (opNameEl) opNameEl.value = state.operationName;
  localStorage.removeItem('cse_v2_data');
  refreshGraph();
  populateDropdowns();
  hideEditor();
  const analysisEl = document.getElementById('analysis-output');
  if (analysisEl) analysisEl.innerHTML = defaultEmptyState();
  const analyticsEl = document.getElementById('analytics-content');
  if (analyticsEl) analyticsEl.innerHTML = '<p class="help-text">Build a graph and click Analyze to see analytics.</p>';
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.disabled = true;
  showToast('Graph cleared', 'info');
}

function exportJSON() {
  const data = {
    nodes: state.nodes,
    edges: state.edges,
    operationName: state.operationName,
    version: '2.0',
    exported: new Date().toISOString()
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `cse_${state.operationName.replace(/\s+/g, '_').toLowerCase()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('JSON exported', 'success');
}

function importJSON(file) {
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (Array.isArray(data.nodes) && Array.isArray(data.edges)) {
        state.nodes = data.nodes;
        state.edges = data.edges;
        state.operationName = data.operationName || 'Imported Operation';
        const opNameEl = document.getElementById('op-name');
        if (opNameEl) opNameEl.value = state.operationName;
        refreshGraph();
        populateDropdowns();
        showToast('JSON imported', 'success');
      } else {
        showToast('Invalid file format', 'error');
      }
    } catch (err) {
      showToast('Import failed: ' + err.message, 'error');
    }
  };
  reader.readAsText(file);
}

// ============================================================================
// 4. CYTOSCAPE INITIALIZATION
// ============================================================================

function initCytoscape() {
  state.cy = cytoscape({
    container: document.getElementById('cy'),
    elements: [],
    style: [
      {
        selector: 'node',
        style: {
          'background-color': n => NODE_COLORS[n.data('type')] || '#888888',
          'width': n => 18 + (n.data('sizeValue') || 5) * 5,
          'height': n => 18 + (n.data('sizeValue') || 5) * 5,
          'label': n => n.data('label') || '',
          'color': '#333333',
          'font-size': '10px',
          'text-valign': 'bottom',
          'text-halign': 'center',
          'text-margin-y': 6,
          'text-background-color': '#ffffff',
          'text-background-opacity': 0.9,
          'text-background-padding': '1px 3px',
          'border-width': 2,
          'border-color': n => NODE_COLORS[n.data('type')] || '#888888',
          'border-opacity': 0.7,
          'text-wrap': 'wrap',
          'text-max-width': '80px'
        }
      },
      {
        selector: 'node:selected',
        style: {
          'border-width': 3,
          'border-color': '#1a365d',
          'border-opacity': 1
        }
      },
      {
        selector: 'edge',
        style: {
          'width': 1.5,
          'line-color': e => EDGE_COLORS[e.data('relation')] || '#999999',
          'target-arrow-color': e => EDGE_COLORS[e.data('relation')] || '#999999',
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
          'label': e => e.data('relation') || '',
          'color': '#666666',
          'font-size': '8px',
          'text-rotation': 'autorotate',
          'text-margin-y': -6,
          'text-background-color': '#ffffff',
          'text-background-opacity': 0.9,
          'text-background-padding': '1px 2px',
          'arrow-scale': 1,
          'line-style': e => e.data('relation') === 'DEPENDS_ON' ? 'dashed' : 'solid'
        }
      },
      {
        selector: 'edge:selected',
        style: {
          'width': 3,
          'line-color': '#1a365d',
          'target-arrow-color': '#1a365d'
        }
      }
    ],
    layout: {
      name: 'cose',
      padding: 30,
      animate: true,
      animationDuration: 300
    },
    minZoom: 0.1,
    maxZoom: 3,
    wheelSensitivity: 0.3
  });

  state.cy.on('tap', 'node', e => {
    e.stopPropagation();
    selectElement(e.target.id(), 'node');
  });

  state.cy.on('tap', 'edge', e => {
    e.stopPropagation();
    selectElement(e.target.id(), 'edge');
  });

  state.cy.on('tap', e => {
    if (e.target === state.cy) deselectAll();
  });
}

// ============================================================================
// 5. CRUD OPERATIONS
// ============================================================================

function addNode() {
  const type = document.getElementById('node-type').value;
  const labelEl = document.getElementById('node-label');
  const label = labelEl ? labelEl.value.trim() : '';
  if (!label) { showToast('Label required', 'error'); return; }

  const id = `n_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const node = { id, type, label };

  if (type === 'STAKEHOLDER') {
    const inf = document.getElementById('stakeholder-influence');
    const intr = document.getElementById('stakeholder-interest');
    const pos = document.getElementById('stakeholder-position');
    node.influence = inf ? parseInt(inf.value) : 5;
    node.interest = intr ? parseInt(intr.value) : 5;
    node.position = pos ? pos.value : 'unknown';
  } else if (type === 'OBJECTIVE') {
    const pri = document.getElementById('objective-priority');
    const tf = document.getElementById('objective-timeframe');
    node.priority = pri ? pri.value : 'medium';
    node.timeframe = tf ? tf.value : '';
  } else if (type === 'RESOURCE') {
    const rt = document.getElementById('resource-type');
    const av = document.getElementById('resource-availability');
    node.resourceType = rt ? rt.value : 'financial';
    node.availability = av ? parseInt(av.value) : 5;
  } else if (type === 'RISK') {
    const rp = document.getElementById('risk-probability');
    const ri = document.getElementById('risk-impact');
    const rc = document.getElementById('risk-category');
    node.probability = rp ? parseInt(rp.value) : 5;
    node.impact = ri ? parseInt(ri.value) : 5;
    node.riskCategory = rc ? rc.value : 'operational';
  } else if (type === 'ACTION') {
    const ae = document.getElementById('action-effort');
    const ast = document.getElementById('action-status');
    node.effort = ae ? parseInt(ae.value) : 5;
    node.status = ast ? ast.value : 'planned';
  }

  state.nodes.push(node);
  if (labelEl) labelEl.value = '';
  refreshGraph();
  populateDropdowns();
  showToast(`${type} "${label}" added`, 'success');
}

function addEdge() {
  const srcEl = document.getElementById('edge-source');
  const tgtEl = document.getElementById('edge-target');
  const relEl = document.getElementById('edge-relation');
  const source = srcEl ? srcEl.value : '';
  const target = tgtEl ? tgtEl.value : '';
  const relation = relEl ? relEl.value : 'INFLUENCES';

  if (!source || !target) { showToast('Source and target required', 'error'); return; }
  if (source === target) { showToast('Self-references not allowed', 'error'); return; }

  const id = `e_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  state.edges.push({ id, source, target, relation });
  refreshGraph();
  showToast('Relationship added', 'success');
}

function selectElement(id, etype) {
  state.selectedId = id;
  state.selectedType = etype;
  if (state.cy) state.cy.$(`#${id}`).select();
  showEditor();
}

function deselectAll() {
  state.selectedId = null;
  state.selectedType = null;
  if (state.cy) state.cy.$(':selected').unselect();
  hideEditor();
}

function showEditor() {
  const editor = document.getElementById('selected-editor');
  const form = document.getElementById('selected-form');
  if (!editor || !form) return;
  editor.style.display = 'block';

  if (state.selectedType === 'node') {
    const node = state.nodes.find(n => n.id === state.selectedId);
    if (!node) return;
    form.innerHTML = buildNodeEditForm(node);
  } else if (state.selectedType === 'edge') {
    const edge = state.edges.find(e => e.id === state.selectedId);
    if (!edge) return;
    form.innerHTML = buildEdgeEditForm(edge);
  }
}

function hideEditor() {
  const editor = document.getElementById('selected-editor');
  if (editor) editor.style.display = 'none';
}

function updateSelected() {
  if (!state.selectedId || !state.selectedType) return;

  if (state.selectedType === 'node') {
    const node = state.nodes.find(n => n.id === state.selectedId);
    if (!node) return;

    const labelEl = document.getElementById('edit-label');
    if (labelEl && labelEl.value.trim()) node.label = labelEl.value.trim();

    if (node.type === 'STAKEHOLDER') {
      const inf = document.getElementById('edit-influence');
      const intr = document.getElementById('edit-interest');
      const pos = document.getElementById('edit-position');
      if (inf) node.influence = parseInt(inf.value);
      if (intr) node.interest = parseInt(intr.value);
      if (pos) node.position = pos.value;
    } else if (node.type === 'OBJECTIVE') {
      const pri = document.getElementById('edit-priority');
      const tf = document.getElementById('edit-timeframe');
      if (pri) node.priority = pri.value;
      if (tf) node.timeframe = tf.value;
    } else if (node.type === 'RESOURCE') {
      const rt = document.getElementById('edit-resource-type');
      const av = document.getElementById('edit-availability');
      if (rt) node.resourceType = rt.value;
      if (av) node.availability = parseInt(av.value);
    } else if (node.type === 'RISK') {
      const rp = document.getElementById('edit-probability');
      const ri = document.getElementById('edit-impact');
      const rc = document.getElementById('edit-risk-category');
      if (rp) node.probability = parseInt(rp.value);
      if (ri) node.impact = parseInt(ri.value);
      if (rc) node.riskCategory = rc.value;
    } else if (node.type === 'ACTION') {
      const ae = document.getElementById('edit-effort');
      const ast = document.getElementById('edit-status');
      if (ae) node.effort = parseInt(ae.value);
      if (ast) node.status = ast.value;
    }
  } else if (state.selectedType === 'edge') {
    const edge = state.edges.find(e => e.id === state.selectedId);
    if (!edge) return;
    const relEl = document.getElementById('edit-relation');
    if (relEl) edge.relation = relEl.value;
  }

  refreshGraph();
  showEditor();
  showToast('Updated', 'success');
}

function deleteSelected() {
  if (!state.selectedId || !state.selectedType) return;

  if (state.selectedType === 'node') {
    state.nodes = state.nodes.filter(n => n.id !== state.selectedId);
    state.edges = state.edges.filter(e => e.source !== state.selectedId && e.target !== state.selectedId);
  } else {
    state.edges = state.edges.filter(e => e.id !== state.selectedId);
  }

  deselectAll();
  refreshGraph();
  populateDropdowns();
  showToast('Deleted', 'info');
}

function refreshGraph() {
  if (!state.cy) return;

  const elements = [];

  state.nodes.forEach(node => {
    const sizeAttr = NODE_SIZE_ATTR[node.type];
    const sizeValue = sizeAttr ? (node[sizeAttr] || 5) : 5;
    elements.push({
      data: {
        id: node.id,
        type: node.type,
        label: node.label,
        sizeValue: sizeValue
      }
    });
  });

  state.edges.forEach(edge => {
    elements.push({
      data: {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        relation: edge.relation
      }
    });
  });

  state.cy.elements().remove();
  state.cy.add(elements);

  const layout = state.cy.layout({
    name: 'cose',
    padding: 30,
    animate: true,
    animationDuration: 300
  });
  layout.run();
}

function populateDropdowns() {
  const srcEl = document.getElementById('edge-source');
  const tgtEl = document.getElementById('edge-target');
  if (!srcEl || !tgtEl) return;

  const prevSrc = srcEl.value;
  const prevTgt = tgtEl.value;

  srcEl.innerHTML = '<option value="">-- Select Source --</option>';
  tgtEl.innerHTML = '<option value="">-- Select Target --</option>';

  state.nodes.forEach(node => {
    const opt1 = document.createElement('option');
    opt1.value = node.id;
    opt1.textContent = `[${node.type}] ${node.label}`;
    if (node.id === prevSrc) opt1.selected = true;
    srcEl.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = node.id;
    opt2.textContent = `[${node.type}] ${node.label}`;
    if (node.id === prevTgt) opt2.selected = true;
    tgtEl.appendChild(opt2);
  });
}

// ============================================================================
// 6. DYNAMIC FORM FIELDS
// ============================================================================

function updateDynamicFields() {
  const typeEl = document.getElementById('node-type');
  const container = document.getElementById('node-dynamic-fields');
  if (!typeEl || !container) return;

  const type = typeEl.value;

  const forms = {
    STAKEHOLDER: `
      <label class="dynamic-label">Influence</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="stakeholder-influence" min="1" max="10" value="5" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">5</span>
      </div>
      <label class="dynamic-label">Interest</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="stakeholder-interest" min="1" max="10" value="5" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">5</span>
      </div>
      <label class="dynamic-label">Position</label>
      <select id="stakeholder-position" class="dynamic-input">
        <option value="ally">Ally</option>
        <option value="neutral" selected>Neutral</option>
        <option value="adversary">Adversary</option>
        <option value="unknown">Unknown</option>
      </select>
    `,
    OBJECTIVE: `
      <label class="dynamic-label">Priority</label>
      <select id="objective-priority" class="dynamic-input">
        <option value="critical">Critical</option>
        <option value="high">High</option>
        <option value="medium" selected>Medium</option>
        <option value="low">Low</option>
      </select>
      <label class="dynamic-label">Timeframe</label>
      <input type="text" id="objective-timeframe" class="dynamic-input" placeholder="e.g., Q3 2025">
    `,
    RESOURCE: `
      <label class="dynamic-label">Type</label>
      <select id="resource-type" class="dynamic-input">
        <option value="financial">Financial</option>
        <option value="human">Human Capital</option>
        <option value="intellectual">Intellectual Property</option>
        <option value="physical">Physical Assets</option>
        <option value="network">Network/Relationships</option>
      </select>
      <label class="dynamic-label">Availability</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="resource-availability" min="1" max="10" value="5" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">5</span>
      </div>
    `,
    RISK: `
      <label class="dynamic-label">Probability</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="risk-probability" min="1" max="10" value="5" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">5</span>
      </div>
      <label class="dynamic-label">Impact</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="risk-impact" min="1" max="10" value="5" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">5</span>
      </div>
      <label class="dynamic-label">Category</label>
      <select id="risk-category" class="dynamic-input">
        <option value="political">Political</option>
        <option value="market">Market</option>
        <option value="operational" selected>Operational</option>
        <option value="financial">Financial</option>
        <option value="legal">Legal</option>
        <option value="regulatory">Regulatory</option>
      </select>
    `,
    ACTION: `
      <label class="dynamic-label">Effort</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="action-effort" min="1" max="10" value="5" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">5</span>
      </div>
      <label class="dynamic-label">Status</label>
      <select id="action-status" class="dynamic-input">
        <option value="planned" selected>Planned</option>
        <option value="active">Active</option>
        <option value="completed">Completed</option>
      </select>
    `
  };

  container.innerHTML = forms[type] || '';
}

// ============================================================================
// 7. EDIT FORM BUILDERS
// ============================================================================

function buildNodeEditForm(node) {
  let html = `
    <div class="edit-form-grid">
      <label class="dynamic-label">Label</label>
      <input type="text" id="edit-label" class="dynamic-input" value="${escapeHtml(node.label)}">
      <label class="dynamic-label">Type</label>
      <span class="dynamic-input type-badge" style="background:${NODE_COLORS[node.type]}20;color:${NODE_COLORS[node.type]};">${node.type}</span>
  `;

  if (node.type === 'STAKEHOLDER') {
    html += `
      <label class="dynamic-label">Influence</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="edit-influence" min="1" max="10" value="${node.influence || 5}" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">${node.influence || 5}</span>
      </div>
      <label class="dynamic-label">Interest</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="edit-interest" min="1" max="10" value="${node.interest || 5}" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">${node.interest || 5}</span>
      </div>
      <label class="dynamic-label">Position</label>
      <select id="edit-position" class="dynamic-input">
        <option value="ally" ${node.position === 'ally' ? 'selected' : ''}>Ally</option>
        <option value="neutral" ${node.position === 'neutral' ? 'selected' : ''}>Neutral</option>
        <option value="adversary" ${node.position === 'adversary' ? 'selected' : ''}>Adversary</option>
        <option value="unknown" ${node.position === 'unknown' ? 'selected' : ''}>Unknown</option>
      </select>
    `;
  } else if (node.type === 'OBJECTIVE') {
    html += `
      <label class="dynamic-label">Priority</label>
      <select id="edit-priority" class="dynamic-input">
        <option value="critical" ${node.priority === 'critical' ? 'selected' : ''}>Critical</option>
        <option value="high" ${node.priority === 'high' ? 'selected' : ''}>High</option>
        <option value="medium" ${node.priority === 'medium' ? 'selected' : ''}>Medium</option>
        <option value="low" ${node.priority === 'low' ? 'selected' : ''}>Low</option>
      </select>
      <label class="dynamic-label">Timeframe</label>
      <input type="text" id="edit-timeframe" class="dynamic-input" value="${escapeHtml(node.timeframe || '')}">
    `;
  } else if (node.type === 'RESOURCE') {
    html += `
      <label class="dynamic-label">Type</label>
      <select id="edit-resource-type" class="dynamic-input">
        <option value="financial" ${node.resourceType === 'financial' ? 'selected' : ''}>Financial</option>
        <option value="human" ${node.resourceType === 'human' ? 'selected' : ''}>Human Capital</option>
        <option value="intellectual" ${node.resourceType === 'intellectual' ? 'selected' : ''}>Intellectual Property</option>
        <option value="physical" ${node.resourceType === 'physical' ? 'selected' : ''}>Physical Assets</option>
        <option value="network" ${node.resourceType === 'network' ? 'selected' : ''}>Network/Relationships</option>
      </select>
      <label class="dynamic-label">Availability</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="edit-availability" min="1" max="10" value="${node.availability || 5}" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">${node.availability || 5}</span>
      </div>
    `;
  } else if (node.type === 'RISK') {
    html += `
      <label class="dynamic-label">Probability</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="edit-probability" min="1" max="10" value="${node.probability || 5}" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">${node.probability || 5}</span>
      </div>
      <label class="dynamic-label">Impact</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="edit-impact" min="1" max="10" value="${node.impact || 5}" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">${node.impact || 5}</span>
      </div>
      <label class="dynamic-label">Category</label>
      <select id="edit-risk-category" class="dynamic-input">
        <option value="political" ${node.riskCategory === 'political' ? 'selected' : ''}>Political</option>
        <option value="market" ${node.riskCategory === 'market' ? 'selected' : ''}>Market</option>
        <option value="operational" ${node.riskCategory === 'operational' ? 'selected' : ''}>Operational</option>
        <option value="financial" ${node.riskCategory === 'financial' ? 'selected' : ''}>Financial</option>
        <option value="legal" ${node.riskCategory === 'legal' ? 'selected' : ''}>Legal</option>
        <option value="regulatory" ${node.riskCategory === 'regulatory' ? 'selected' : ''}>Regulatory</option>
      </select>
    `;
  } else if (node.type === 'ACTION') {
    html += `
      <label class="dynamic-label">Effort</label>
      <div class="dynamic-input range-wrap">
        <input type="range" id="edit-effort" min="1" max="10" value="${node.effort || 5}" oninput="this.nextElementSibling.textContent=this.value">
        <span class="range-val">${node.effort || 5}</span>
      </div>
      <label class="dynamic-label">Status</label>
      <select id="edit-status" class="dynamic-input">
        <option value="planned" ${node.status === 'planned' ? 'selected' : ''}>Planned</option>
        <option value="active" ${node.status === 'active' ? 'selected' : ''}>Active</option>
        <option value="completed" ${node.status === 'completed' ? 'selected' : ''}>Completed</option>
      </select>
    `;
  }

  html += '</div>';
  return html;
}

function buildEdgeEditForm(edge) {
  const srcNode = state.nodes.find(n => n.id === edge.source);
  const tgtNode = state.nodes.find(n => n.id === edge.target);
  const srcLabel = srcNode ? srcNode.label : edge.source;
  const tgtLabel = tgtNode ? tgtNode.label : edge.target;

  return `
    <div class="edit-form-grid">
      <label class="dynamic-label">Source</label>
      <span class="dynamic-input">${escapeHtml(srcLabel)}</span>
      <label class="dynamic-label">Target</label>
      <span class="dynamic-input">${escapeHtml(tgtLabel)}</span>
      <label class="dynamic-label">Relation</label>
      <select id="edit-relation" class="dynamic-input">
        <option value="INFLUENCES" ${edge.relation === 'INFLUENCES' ? 'selected' : ''}>Influences</option>
        <option value="DEPENDS_ON" ${edge.relation === 'DEPENDS_ON' ? 'selected' : ''}>Depends On</option>
        <option value="CONFLICTS_WITH" ${edge.relation === 'CONFLICTS_WITH' ? 'selected' : ''}>Conflicts With</option>
        <option value="ALIGNS_WITH" ${edge.relation === 'ALIGNS_WITH' ? 'selected' : ''}>Aligns With</option>
        <option value="REQUIRES" ${edge.relation === 'REQUIRES' ? 'selected' : ''}>Requires</option>
      </select>
    </div>
  `;
}


// ============================================================================
// 8. GRAPH ANALYTICS — REAL ALGORITHMS
// ============================================================================

// --- 8.0 Adjacency / Graph Helpers ---

function buildAdjacencyDirected() {
  const adj = {};
  state.nodes.forEach(n => { adj[n.id] = []; });
  state.edges.forEach(e => {
    if (adj[e.source]) adj[e.source].push(e.target);
  });
  return adj;
}

function buildAdjacencyUndirected() {
  const adj = {};
  state.nodes.forEach(n => { adj[n.id] = []; });
  state.edges.forEach(e => {
    if (adj[e.source]) adj[e.source].push(e.target);
    if (adj[e.target]) adj[e.target].push(e.source);
  });
  return adj;
}

function buildAdjacencyByRelation(relation) {
  const adj = {};
  state.nodes.forEach(n => { adj[n.id] = []; });
  state.edges.forEach(e => {
    if (e.relation === relation) {
      if (adj[e.source]) adj[e.source].push(e.target);
    }
  });
  return adj;
}

function buildReverseAdjacency() {
  const radj = {};
  state.nodes.forEach(n => { radj[n.id] = []; });
  state.edges.forEach(e => {
    if (radj[e.target]) radj[e.target].push(e.source);
  });
  return radj;
}

function buildReverseAdjacencyByRelation(relation) {
  const radj = {};
  state.nodes.forEach(n => { radj[n.id] = []; });
  state.edges.forEach(e => {
    if (e.relation === relation && radj[e.target]) {
      radj[e.target].push(e.source);
    }
  });
  return radj;
}

function bfsShortestPaths(source, adj, allNodeIds) {
  const dist = {};
  const paths = {};
  allNodeIds.forEach(id => { dist[id] = Infinity; paths[id] = 0; });
  dist[source] = 0;
  paths[source] = 1;

  const queue = [source];
  const order = [];

  while (queue.length > 0) {
    const v = queue.shift();
    order.push(v);
    (adj[v] || []).forEach(w => {
      if (dist[w] === Infinity) {
        dist[w] = dist[v] + 1;
        queue.push(w);
      }
      if (dist[w] === dist[v] + 1) {
        paths[w] += paths[v];
      }
    });
  }

  return { dist, paths, order };
}

// --- 8.1 Degree Centrality ---

function computeDegreeCentrality() {
  const adj = buildAdjacencyDirected();
  const radj = buildReverseAdjacency();
  const result = {};
  const maxPossible = Math.max(state.nodes.length - 1, 1);

  state.nodes.forEach(n => {
    const outDegree = (adj[n.id] || []).length;
    const inDegree = (radj[n.id] || []).length;
    result[n.id] = {
      degree: outDegree + inDegree,
      inDegree,
      outDegree,
      normalized: (outDegree + inDegree) / (2 * maxPossible)
    };
  });

  return result;
}

// --- 8.2 Betweenness Centrality — Brandes' Algorithm ---

function computeBetweennessCentrality() {
  const adj = buildAdjacencyUndirected();
  const nodeIds = state.nodes.map(n => n.id);
  const C = {};

  nodeIds.forEach(v => { C[v] = 0; });

  nodeIds.forEach(s => {
    const S = [];
    const P = {};
    nodeIds.forEach(w => { P[w] = []; });
    const sigma = {};
    nodeIds.forEach(t => { sigma[t] = 0; });
    sigma[s] = 1;
    const d = {};
    nodeIds.forEach(t => { d[t] = -1; });
    d[s] = 0;

    const Q = [s];

    while (Q.length > 0) {
      const v = Q.shift();
      S.push(v);
      (adj[v] || []).forEach(w => {
        if (d[w] < 0) {
          Q.push(w);
          d[w] = d[v] + 1;
        }
        if (d[w] === d[v] + 1) {
          sigma[w] += sigma[v];
          P[w].push(v);
        }
      });
    }

    const delta = {};
    nodeIds.forEach(v => { delta[v] = 0; });

    while (S.length > 0) {
      const w = S.pop();
      P[w].forEach(v => {
        delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      });
      if (w !== s) {
        C[w] += delta[w];
      }
    }
  });

  // Normalize for undirected graphs: divide by 2 (each path counted twice)
  // and normalize by (N-1)*(N-2)/2
  const N = nodeIds.length;
  const norm = N > 2 ? ((N - 1) * (N - 2) / 2) : 1;

  nodeIds.forEach(v => {
    C[v] = C[v] / 2 / norm;
  });

  return C;
}

// --- 8.3 Closeness Centrality ---

function computeClosenessCentrality() {
  const adj = buildAdjacencyUndirected();
  const nodeIds = state.nodes.map(n => n.id);
  const result = {};
  const N = nodeIds.length;

  nodeIds.forEach(s => {
    const { dist } = bfsShortestPaths(s, adj, nodeIds);
    let sumDist = 0;
    let reachable = 0;

    nodeIds.forEach(t => {
      if (s !== t && dist[t] !== Infinity) {
        sumDist += dist[t];
        reachable++;
      }
    });

    if (reachable === 0 || sumDist === 0) {
      result[s] = 0;
    } else {
      const harmonicMean = reachable / sumDist;
      result[s] = harmonicMean;
    }
  });

  return result;
}

// --- 8.4 Eigenvector Centrality — Power Iteration ---

function computeEigenvectorCentrality(maxIterations = 100, tolerance = 1e-6) {
  const adj = buildAdjacencyUndirected();
  const nodeIds = state.nodes.map(n => n.id);
  const N = nodeIds.length;
  if (N === 0) return {};

  // Build adjacency matrix as map
  const A = {};
  nodeIds.forEach(i => {
    A[i] = {};
    nodeIds.forEach(j => { A[i][j] = 0; });
    (adj[i] || []).forEach(j => { A[i][j] = 1; });
  });

  let x = {};
  nodeIds.forEach(id => { x[id] = 1.0 / N; });

  for (let iter = 0; iter < maxIterations; iter++) {
    const xNew = {};
    nodeIds.forEach(i => {
      let sum = 0;
      nodeIds.forEach(j => {
        sum += (A[i][j] || 0) * (x[j] || 0);
      });
      xNew[i] = sum;
    });

    // Normalize
    let norm = 0;
    nodeIds.forEach(i => { norm += xNew[i] * xNew[i]; });
    norm = Math.sqrt(norm);
    if (norm === 0) norm = 1;

    let diff = 0;
    nodeIds.forEach(i => {
      xNew[i] /= norm;
      diff += Math.abs(xNew[i] - x[i]);
    });

    x = xNew;
    if (diff < tolerance) break;
  }

  return x;
}

// --- 8.5 Compute All Centralities ---

function computeAllCentralities() {
  const degree = computeDegreeCentrality();
  const betweenness = computeBetweennessCentrality();
  const closeness = computeClosenessCentrality();
  const eigenvector = computeEigenvectorCentrality();

  const result = {};
  state.nodes.forEach(n => {
    result[n.id] = {
      node: n,
      degree: degree[n.id] || { degree: 0, inDegree: 0, outDegree: 0, normalized: 0 },
      betweenness: betweenness[n.id] || 0,
      closeness: closeness[n.id] || 0,
      eigenvector: eigenvector[n.id] || 0
    };
  });

  return result;
}

// --- 8.6 Power Map ---

function buildPowerMap(centralities) {
  const stakeholders = state.nodes.filter(n => n.type === 'STAKEHOLDER');
  if (stakeholders.length === 0) return [];

  const mapped = stakeholders.map(s => {
    const c = centralities[s.id];
    return {
      node: s,
      betweenness: c ? c.betweenness : 0,
      influence: s.influence || 5,
      interest: s.interest || 5,
      position: s.position || 'unknown',
      powerScore: (c ? c.betweenness : 0) * 0.4 + ((s.influence || 5) / 10) * 0.3 + ((s.interest || 5) / 10) * 0.3
    };
  });

  mapped.sort((a, b) => b.powerScore - a.powerScore);
  return mapped;
}

// --- 8.7 Dependency Chain Tracing ---

function traceDependencyChain(objectiveId) {
  const radjDepends = buildReverseAdjacencyByRelation('DEPENDS_ON');
  const radjRequires = buildReverseAdjacencyByRelation('REQUIRES');

  const visited = new Set();
  const chain = [];

  function traceDepthFirst(nodeId, depth) {
    if (visited.has(nodeId)) return depth;
    visited.add(nodeId);

    const node = state.nodes.find(n => n.id === nodeId);
    if (!node) return depth;

    if (nodeId !== objectiveId) {
      chain.push({ node, depth, relation: depth === 1 ? 'direct' : 'transitive' });
    }

    const deps = [...(radjDepends[nodeId] || []), ...(radjRequires[nodeId] || [])];
    let maxDepth = depth;

    deps.forEach(depId => {
      const d = traceDepthFirst(depId, depth + 1);
      if (d > maxDepth) maxDepth = d;
    });

    return maxDepth;
  }

  const depth = traceDepthFirst(objectiveId, 0);

  // Group by depth for critical path analysis
  const layers = {};
  chain.forEach(c => {
    if (!layers[c.depth]) layers[c.depth] = [];
    layers[c.depth].push(c);
  });

  return { chain, depth, layers };
}

// --- 8.8 Coalition Detection ---

function detectCoalitions() {
  const adjAligns = buildAdjacencyByRelation('ALIGNS_WITH');
  const visited = new Set();
  const coalitions = [];

  state.nodes.forEach(n => {
    if (visited.has(n.id)) return;
    const aligned = adjAligns[n.id] || [];
    if (aligned.length === 0) return; // No alignment edges

    const component = [];
    const stack = [n.id];

    while (stack.length > 0) {
      const currId = stack.pop();
      if (visited.has(currId)) continue;
      visited.add(currId);

      const currNode = state.nodes.find(x => x.id === currId);
      if (currNode) component.push(currNode);

      (adjAligns[currId] || []).forEach(neighbor => {
        if (!visited.has(neighbor)) stack.push(neighbor);
      });
    }

    if (component.length > 1) {
      coalitions.push({
        members: component,
        size: component.length,
        influenceSum: component.reduce((s, m) => s + (m.influence || 5), 0),
        avgInfluence: component.reduce((s, m) => s + (m.influence || 5), 0) / component.length
      });
    }
  });

  coalitions.sort((a, b) => b.influenceSum - a.influenceSum);
  return coalitions;
}

// --- 8.9 Vulnerability Analysis ---

function analyzeVulnerabilities(objectives) {
  const adj = buildAdjacencyDirected();
  const paths = [];

  objectives.forEach(obj => {
    const riskNodes = state.nodes.filter(n => n.type === 'RISK');

    riskNodes.forEach(risk => {
      // BFS from risk to find paths to objective
      const visited = new Set();
      const queue = [{ id: risk.id, path: [risk.id], prob: (risk.probability || 5) / 10 }];
      const foundPaths = [];

      while (queue.length > 0) {
        const curr = queue.shift();
        if (curr.id === obj.id) {
          foundPaths.push({
            risk,
            objective: obj,
            path: curr.path.map(id => state.nodes.find(n => n.id === id)).filter(Boolean),
            probability: curr.prob,
            impact: (risk.impact || 5) / 10,
            exposureScore: curr.prob * (risk.impact || 5) / 10
          });
          continue;
        }

        (adj[curr.id] || []).forEach(nextId => {
          if (!visited.has(nextId) && curr.path.length < 8) {
            visited.add(nextId);
            const nextNode = state.nodes.find(n => n.id === nextId);
            const nextProb = curr.prob * (nextNode && nextNode.probability ? nextNode.probability / 10 : 1);
            queue.push({ id: nextId, path: [...curr.path, nextId], prob: nextProb });
          }
        });
      }

      if (foundPaths.length > 0) {
        // Take the highest exposure path
        foundPaths.sort((a, b) => b.exposureScore - a.exposureScore);
        paths.push(foundPaths[0]);
      }
    });
  });

  // Sort by exposure score descending
  paths.sort((a, b) => b.exposureScore - a.exposureScore);
  return paths;
}

// --- 8.10 Resource Gap Analysis ---

function analyzeResourceGaps(objectives) {
  const gaps = [];
  const adjRequires = buildAdjacencyByRelation('REQUIRES');
  const resources = state.nodes.filter(n => n.type === 'RESOURCE');

  objectives.forEach(obj => {
    // Collect all resources required (transitive)
    const requiredIds = new Set();
    const queue = [obj.id];
    const visited = new Set();

    while (queue.length > 0) {
      const curr = queue.shift();
      if (visited.has(curr)) continue;
      visited.add(curr);

      (adjRequires[curr] || []).forEach(reqId => {
        requiredIds.add(reqId);
        queue.push(reqId);
      });
    }

    const requiredResources = [];
    requiredIds.forEach(id => {
      const n = state.nodes.find(x => x.id === id);
      if (n && n.type === 'RESOURCE') requiredResources.push(n);
    });

    // Check availability
    const available = [];
    const shortfall = [];

    requiredResources.forEach(req => {
      const avail = resources.find(r => r.id === req.id);
      if (avail && (avail.availability || 5) >= 5) {
        available.push({ resource: avail, availability: avail.availability });
      } else {
        shortfall.push({
          resource: req,
          required: 5,
          available: avail ? (avail.availability || 0) : 0,
          gap: avail ? Math.max(0, 5 - (avail.availability || 0)) : 5
        });
      }
    });

    if (shortfall.length > 0 || requiredResources.length === 0) {
      gaps.push({
        objective: obj,
        requiredCount: requiredResources.length,
        availableCount: available.length,
        shortfallCount: shortfall.length,
        shortfall,
        available
      });
    }
  });

  return gaps;
}

// --- 8.11 Feasibility Scoring ---

function computeFeasibility(objective, chain, centralities) {
  // resource_availability
  const adjRequires = buildAdjacencyByRelation('REQUIRES');
  const resources = state.nodes.filter(n => n.type === 'RESOURCE');
  const requiredIds = new Set();
  const queue = [objective.id];
  const visited = new Set();
  while (queue.length > 0) {
    const curr = queue.shift();
    if (visited.has(curr)) continue;
    visited.add(curr);
    (adjRequires[curr] || []).forEach(reqId => {
      requiredIds.add(reqId);
      queue.push(reqId);
    });
  }

  const requiredResources = [];
  requiredIds.forEach(id => {
    const n = state.nodes.find(x => x.id === id);
    if (n && n.type === 'RESOURCE') requiredResources.push(n);
  });

  let resourceScore = 1.0;
  if (requiredResources.length > 0) {
    let totalAvail = 0;
    let totalReq = 0;
    requiredResources.forEach(r => {
      const avail = resources.find(res => res.id === r.id);
      totalAvail += avail ? (avail.availability || 0) : 0;
      totalReq += 10;
    });
    resourceScore = Math.min(1.0, totalAvail / totalReq);
  }

  // stakeholder_support
  const stakeholders = state.nodes.filter(n => n.type === 'STAKEHOLDER');
  let stakeholderScore = 0.5;
  if (stakeholders.length > 0) {
    const influencers = stakeholders.filter(s => (s.influence || 5) >= 5);
    if (influencers.length > 0) {
      const avgPos = influencers.reduce((sum, s) => {
        return sum + (POSITION_SCORE[s.position || 'unknown'] || 0.3);
      }, 0) / influencers.length;
      stakeholderScore = avgPos;
    }
  }

  // risk_exposure
  const riskPaths = analyzeVulnerabilities([objective]);
  let riskScore = 1.0;
  if (riskPaths.length > 0) {
    const maxExposure = Math.max(...riskPaths.map(p => p.exposureScore));
    riskScore = Math.max(0, 1 - maxExposure);
  }

  // dependency_readiness
  let dependencyScore = 1.0;
  if (chain.chain.length > 0) {
    const resolved = chain.chain.filter(c => {
      if (c.node.type === 'ACTION') return c.node.status === 'completed';
      if (c.node.type === 'OBJECTIVE') return false;
      return true;
    }).length;
    dependencyScore = chain.chain.length > 0 ? resolved / chain.chain.length : 1;
  }

  const score = resourceScore * 0.25 +
                stakeholderScore * 0.25 +
                riskScore * 0.25 +
                dependencyScore * 0.25;

  return {
    score: parseFloat(score.toFixed(3)),
    resource: parseFloat(resourceScore.toFixed(3)),
    stakeholder: parseFloat(stakeholderScore.toFixed(3)),
    risk: parseFloat(riskScore.toFixed(3)),
    dependency: parseFloat(dependencyScore.toFixed(3))
  };
}

// --- 8.12 Bottleneck Identification ---

function identifyBottlenecks(dependencyChains, centralities) {
  const candidates = [];

  dependencyChains.forEach(dc => {
    dc.chain.forEach(c => {
      if (!c.node) return;
      const cent = centralities[c.node.id];
      const betweenness = cent ? cent.betweenness : 0;

      // Bottleneck = high betweenness on critical path
      if (betweenness > 0.05 || c.depth === 1) {
        candidates.push({
          node: c.node,
          betweenness,
          depth: c.depth,
          isDirectDependency: c.depth === 1,
          powerScore: betweenness * 100
        });
      }
    });
  });

  // Deduplicate
  const seen = new Set();
  const unique = [];
  candidates.forEach(c => {
    if (!seen.has(c.node.id)) {
      seen.add(c.node.id);
      unique.push(c);
    }
  });

  unique.sort((a, b) => b.powerScore - a.powerScore);
  return unique;
}

// --- 8.13 Critical Path Analysis ---

function computeCriticalPaths(dependencyChains) {
  return dependencyChains.map(dc => ({
    objective: dc.objective,
    criticalPathLength: dc.depth,
    criticalPathNodes: dc.chain
      .filter(c => c.depth <= 2)
      .map(c => c.node)
  }));
}


// ============================================================================
// 9. STRATEGIC SYNTHESIS — FULL ANALYSIS PIPELINE
// ============================================================================

function runFullAnalysis() {
  if (state.nodes.length === 0) {
    showToast('Build a graph first', 'error');
    return;
  }

  const analytics = {
    nodeCounts: {},
    edgeCounts: {},
    networkDensity: 0,
    centralities: {},
    powerMap: [],
    objectiveFeasibility: [],
    riskExposure: [],
    dependencyChains: [],
    criticalPaths: [],
    bottlenecks: [],
    coalitions: [],
    vulnerabilityPaths: [],
    resourceGaps: [],
    coas: []
  };

  // 1. Basic stats
  const types = ['STAKEHOLDER', 'OBJECTIVE', 'RESOURCE', 'RISK', 'ACTION'];
  let totalNodes = 0;
  types.forEach(t => {
    const count = state.nodes.filter(n => n.type === t).length;
    analytics.nodeCounts[t] = count;
    totalNodes += count;
  });
  analytics.nodeCounts.total = totalNodes;

  const relationTypes = ['INFLUENCES', 'DEPENDS_ON', 'CONFLICTS_WITH', 'ALIGNS_WITH', 'REQUIRES'];
  relationTypes.forEach(r => {
    analytics.edgeCounts[r] = state.edges.filter(e => e.relation === r).length;
  });
  analytics.edgeCounts.total = state.edges.length;

  const possibleEdges = totalNodes * (totalNodes - 1);
  analytics.networkDensity = possibleEdges > 0 ? state.edges.length / possibleEdges : 0;

  // 2. Centrality analysis
  analytics.centralities = computeAllCentralities();
  analytics.powerMap = buildPowerMap(analytics.centralities);

  // 3. Risk exposure
  const allRisks = state.nodes.filter(n => n.type === 'RISK');
  analytics.riskExposure = allRisks.map(r => ({
    node: r,
    exposure: ((r.probability || 5) * (r.impact || 5)) / 100,
    score: (r.probability || 5) * (r.impact || 5)
  })).sort((a, b) => b.score - a.score);

  // 4. Dependency chains and feasibility
  const objectives = state.nodes.filter(n => n.type === 'OBJECTIVE');
  objectives.forEach(obj => {
    const chain = traceDependencyChain(obj.id);
    const feasibility = computeFeasibility(obj, chain, analytics.centralities);
    analytics.dependencyChains.push({
      objective: obj,
      chain,
      depth: chain.depth,
      criticalPath: chain.chain.filter(c => c.depth <= 2)
    });
    analytics.objectiveFeasibility.push({
      objective: obj,
      feasibility,
      score: feasibility.score
    });
  });

  // 5. Critical paths
  analytics.criticalPaths = computeCriticalPaths(analytics.dependencyChains);

  // 6. Bottlenecks
  analytics.bottlenecks = identifyBottlenecks(analytics.dependencyChains, analytics.centralities);

  // 7. Coalitions
  analytics.coalitions = detectCoalitions();

  // 8. Vulnerability paths
  analytics.vulnerabilityPaths = analyzeVulnerabilities(objectives);

  // 9. Resource gaps
  analytics.resourceGaps = analyzeResourceGaps(objectives);

  // 10. Generate COAs
  analytics.coas = generateCOAs(analytics);

  state.analytics = analytics;
  state.generatedPlan = analytics.coas;

  // Render all sections
  renderSituationAssessment(analytics);
  renderStrategicAnalysis(analytics);
  renderCOAs(analytics.coas);
  renderRiskRegister(analytics);
  renderExecutionDashboard(analytics);
  renderAnalyticsPanel(analytics);

  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.disabled = false;
  showToast('Analysis complete', 'success');
}

// ============================================================================
// 10. COURSES OF ACTION (COA) GENERATION
// ============================================================================

function generateCOAs(analytics) {
  const coas = [];

  // Sort objectives by feasibility (highest first)
  const sortedFeasibility = [...analytics.objectiveFeasibility]
    .sort((a, b) => b.score - a.score);

  sortedFeasibility.forEach((of, idx) => {
    const obj = of.objective;
    const score = of.feasibility.score;

    const depChain = analytics.dependencyChains.find(dc => dc.objective.id === obj.id);
    const vulnPaths = analytics.vulnerabilityPaths.filter(vp => vp.objective.id === obj.id);
    const resGap = analytics.resourceGaps.find(rg => rg.objective.id === obj.id);
    const objBottlenecks = analytics.bottlenecks.filter(b => {
      // Check if bottleneck is in this objective's chain
      if (!depChain) return false;
      return depChain.chain.some(c => c.node.id === b.node.id);
    });

    // Gather stakeholders aligned with this objective
    const alignedStakeholders = findAlignedStakeholders(obj);

    let coa;
    if (score >= 0.65) {
      coa = generatePrimaryCOA(obj, of.feasibility, depChain, vulnPaths, alignedStakeholders, idx);
    } else if (score >= 0.35) {
      coa = generatePreparatoryCOA(obj, of.feasibility, depChain, vulnPaths, resGap, alignedStakeholders, objBottlenecks, idx);
    } else {
      coa = generateRemediationCOA(obj, of.feasibility, depChain, vulnPaths, resGap, alignedStakeholders, idx);
    }

    coas.push(coa);
  });

  return coas;
}

function findAlignedStakeholders(objective) {
  const stakeholders = [];

  // Find INFLUENCES edges targeting this objective
  state.edges.forEach(e => {
    if (e.target === objective.id && e.relation === 'INFLUENCES') {
      const s = state.nodes.find(n => n.id === e.source);
      if (s && s.type === 'STAKEHOLDER') {
        stakeholders.push({ who: s.label, role: 'Influencer', engagement: s.position || 'unknown' });
      }
    }
    // Find ALIGNS_WITH edges
    if ((e.target === objective.id || e.source === objective.id) && e.relation === 'ALIGNS_WITH') {
      const otherId = e.source === objective.id ? e.target : e.source;
      const s = state.nodes.find(n => n.id === otherId);
      if (s && s.type === 'STAKEHOLDER' && !stakeholders.some(st => st.who === s.label)) {
        stakeholders.push({ who: s.label, role: 'Aligned', engagement: s.position || 'unknown' });
      }
    }
  });

  return stakeholders;
}

function generatePrimaryCOA(objective, feasibility, depChain, vulnPaths, stakeholders, idx) {
  const phases = buildPhasesFromChain(depChain, objective);
  const risks = vulnPaths.slice(0, 5).map((vp, i) => ({
    risk: vp.risk.label,
    probability: vp.risk.probability || 5,
    impact: vp.risk.impact || 5,
    mitigation: generateMitigation(vp),
    owner: findRiskOwner(vp.risk)
  }));

  return {
    id: `COA-${idx + 1}`,
    objectiveId: objective.id,
    objectiveLabel: objective.label,
    title: `Primary COA: ${objective.label}`,
    type: 'PRIMARY',
    feasibility,
    prerequisites: buildPrerequisites(depChain),
    phases,
    risks,
    decisionPoints: buildDecisionPoints(phases, risks),
    stakeholders: stakeholders.length > 0 ? stakeholders : [{ who: 'TBD', role: 'Lead', engagement: 'unknown' }],
    timeline: estimateTimeline(phases)
  };
}

function generatePreparatoryCOA(objective, feasibility, depChain, vulnPaths, resGap, stakeholders, bottlenecks, idx) {
  const phases = [];

  // Phase 1: Preparation — address gaps and build resources
  const prepActions = [];
  if (resGap && resGap.shortfall.length > 0) {
    resGap.shortfall.forEach(sf => {
      prepActions.push(`Acquire/scale resource: ${sf.resource.label} (gap: ${sf.gap}/10)`);
    });
  }
  stakeholders.filter(s => s.engagement === 'neutral' || s.engagement === 'unknown').forEach(s => {
    prepActions.push(`Engage stakeholder: ${s.who} (current: ${s.engagement})`);
  });
  bottlenecks.forEach(b => {
    prepActions.push(`Address bottleneck: ${b.node.label} (betweenness: ${b.betweenness.toFixed(3)})`);
  });

  if (prepActions.length === 0) prepActions.push('Review dependencies and confirm readiness');

  phases.push({
    number: 1,
    name: 'Preparatory Phase',
    actions: prepActions,
    owner: stakeholders[0] ? stakeholders[0].who : 'Program Lead',
    duration: '2-4 weeks',
    resources: resGap ? resGap.shortfall.map(s => s.resource.label) : [],
    decisionPoint: 'All preparatory items resolved?'
  });

  // Phase 2+: Execution phases from dependency chain
  const execPhases = buildPhasesFromChain(depChain, objective);
  execPhases.forEach((p, i) => {
    p.number = i + 2;
    phases.push(p);
  });

  const risks = vulnPaths.slice(0, 5).map(vp => ({
    risk: vp.risk.label,
    probability: vp.risk.probability || 5,
    impact: vp.risk.impact || 5,
    mitigation: generateMitigation(vp),
    owner: findRiskOwner(vp.risk)
  }));

  return {
    id: `COA-${idx + 1}`,
    objectiveId: objective.id,
    objectiveLabel: objective.label,
    title: `Preparatory + Primary COA: ${objective.label}`,
    type: 'PREPARATORY',
    feasibility,
    prerequisites: buildPrerequisites(depChain),
    phases,
    risks,
    decisionPoints: buildDecisionPoints(phases, risks),
    stakeholders: stakeholders.length > 0 ? stakeholders : [{ who: 'TBD', role: 'Lead', engagement: 'unknown' }],
    timeline: estimateTimeline(phases)
  };
}

function generateRemediationCOA(objective, feasibility, depChain, vulnPaths, resGap, stakeholders, idx) {
  const blockers = [];

  if (resGap && resGap.shortfall.length > 0) {
    resGap.shortfall.forEach(sf => {
      blockers.push({
        type: 'RESOURCE_GAP',
        description: `Insufficient ${sf.resource.label} (available: ${sf.available}/10, required: ${sf.required}/10)`,
        priority: 'CRITICAL'
      });
    });
  }

  vulnPaths.slice(0, 3).forEach(vp => {
    blockers.push({
      type: 'RISK',
      description: `${vp.risk.label} (exposure: ${vp.exposureScore.toFixed(2)})`,
      priority: 'HIGH'
    });
  });

  if (!depChain || depChain.chain.length === 0) {
    blockers.push({
      type: 'DEPENDENCY',
      description: 'No dependency chain defined — objective lacks clear prerequisites',
      priority: 'HIGH'
    });
  }

  stakeholders.filter(s => s.engagement === 'adversary').forEach(s => {
    blockers.push({
      type: 'STAKEHOLDER',
      description: `Adversarial stakeholder: ${s.who}`,
      priority: 'MEDIUM'
    });
  });

  if (blockers.length === 0) {
    blockers.push({
      type: 'GENERAL',
      description: 'Overall feasibility below threshold — review all factors',
      priority: 'MEDIUM'
    });
  }

  const remediationActions = blockers.map(b => {
    if (b.type === 'RESOURCE_GAP') return `Secure funding/resource for: ${b.description}`;
    if (b.type === 'RISK') return `Implement risk mitigation: ${b.description}`;
    if (b.type === 'STAKEHOLDER') return `Develop engagement plan for: ${b.description}`;
    if (b.type === 'DEPENDENCY') return `Define dependencies and prerequisites`;
    return `Address: ${b.description}`;
  });

  return {
    id: `COA-${idx + 1}`,
    objectiveId: objective.id,
    objectiveLabel: objective.label,
    title: `Remediation Report: ${objective.label}`,
    type: 'REMEDIATION',
    feasibility,
    blockers,
    phases: [{
      number: 1,
      name: 'Remediation Phase',
      actions: remediationActions,
      owner: 'Program Lead',
      duration: '4-8 weeks',
      resources: resGap ? resGap.shortfall.map(s => s.resource.label) : [],
      decisionPoint: 'Blockers resolved? Re-assess feasibility.'
    }],
    risks: vulnPaths.slice(0, 5).map(vp => ({
      risk: vp.risk.label,
      probability: vp.risk.probability || 5,
      impact: vp.risk.impact || 5,
      mitigation: generateMitigation(vp),
      owner: findRiskOwner(vp.risk)
    })),
    decisionPoints: [{
      phase: 'End of Remediation',
      criteria: 'All blockers resolved, feasibility re-assessed > 0.35',
      goNoGo: 'Proceed to preparatory phase if feasibility improves'
    }],
    stakeholders: stakeholders.length > 0 ? stakeholders : [{ who: 'TBD', role: 'Lead', engagement: 'unknown' }],
    timeline: '4-8 weeks (remediation only)'
  };
}

function buildPhasesFromChain(depChain, objective) {
  if (!depChain || !depChain.layers) return [{
    number: 1,
    name: 'Execution',
    actions: [`Achieve: ${objective.label}`],
    owner: 'Program Lead',
    duration: 'TBD',
    resources: [],
    decisionPoint: 'Objective achieved?'
  }];

  const layers = depChain.layers;
  const depths = Object.keys(layers).map(Number).sort((a, b) => a - b);

  if (depths.length === 0) return [{
    number: 1,
    name: 'Execution',
    actions: [`Achieve: ${objective.label}`],
    owner: 'Program Lead',
    duration: 'TBD',
    resources: [],
    decisionPoint: 'Objective achieved?'
  }];

  const phases = [];

  // Group layers into phases (every 1-2 layers = 1 phase)
  let phaseNum = 1;
  const layerGroups = [];
  let currentGroup = [];

  depths.forEach((d, i) => {
    currentGroup.push(d);
    if (currentGroup.length >= 2 || i === depths.length - 1) {
      layerGroups.push([...currentGroup]);
      currentGroup = [];
    }
  });
  if (currentGroup.length > 0) layerGroups.push(currentGroup);

  layerGroups.forEach((group, gi) => {
    const actions = [];
    const resources = [];

    group.forEach(d => {
      layers[d].forEach(c => {
        if (c.node.type === 'ACTION') {
          actions.push(`Execute: ${c.node.label} (status: ${c.node.status || 'planned'})`);
          resources.push(c.node.label);
        } else if (c.node.type === 'OBJECTIVE') {
          actions.push(`Sub-objective: ${c.node.label} (${c.node.priority || 'medium'} priority)`);
        } else if (c.node.type === 'RESOURCE') {
          actions.push(`Deploy resource: ${c.node.label}`);
          resources.push(c.node.label);
        } else if (c.node.type === 'STAKEHOLDER') {
          actions.push(`Engage: ${c.node.label} (${c.node.position || 'unknown'})`);
        }
      });
    });

    if (gi === layerGroups.length - 1) {
      actions.push(`Finalize: ${objective.label}`);
    }

    phases.push({
      number: phaseNum++,
      name: gi === 0 ? 'Foundation' : gi === layerGroups.length - 1 ? 'Execution & Close' : `Phase ${gi + 1}`,
      actions: actions.length > 0 ? actions : ['Continue progress'],
      owner: 'Phase Lead',
      duration: gi === 0 ? '2-4 weeks' : gi === layerGroups.length - 1 ? '3-6 weeks' : '2-3 weeks',
      resources,
      decisionPoint: `Phase ${phaseNum - 1} objectives met?`
    });
  });

  return phases;
}

function buildPrerequisites(depChain) {
  if (!depChain || !depChain.chain) return [];

  return depChain.chain.map(c => {
    let status = 'pending';
    if (c.node.type === 'ACTION' && c.node.status === 'completed') status = 'resolved';
    else if (c.node.type === 'ACTION' && c.node.status === 'active') status = 'in-progress';
    else if (c.node.type === 'RESOURCE' && (c.node.availability || 0) >= 5) status = 'available';

    return {
      node: c.node,
      type: c.node.type,
      status,
      mitigation: c.depth > 2 ? 'Long dependency chain — monitor closely' : 'Standard dependency'
    };
  });
}

function buildDecisionPoints(phases, risks) {
  const points = [];

  phases.forEach(p => {
    if (p.decisionPoint) {
      points.push({
        phase: `Phase ${p.number}: ${p.name}`,
        criteria: p.decisionPoint,
        goNoGo: 'Continue to next phase if criteria met'
      });
    }
  });

  if (risks.length > 0) {
    points.push({
      phase: 'Risk Review',
      criteria: `Top risk: ${risks[0].risk} (P:${risks[0].probability}, I:${risks[0].impact})`,
      goNoGo: 'Escalate if probability > 7 or impact > 7'
    });
  }

  return points;
}

function generateMitigation(vulnPath) {
  const risk = vulnPath.risk;
  const cat = risk.riskCategory || 'operational';

  const mitigations = {
    political: 'Engage government affairs; build legislative relationships',
    market: 'Diversify market exposure; strengthen competitive positioning',
    operational: 'Implement redundant processes; strengthen controls',
    financial: 'Secure contingency funding; hedge exposure',
    legal: 'Engage legal counsel; review compliance framework',
    regulatory: 'Proactive regulatory engagement; compliance audit'
  };

  return mitigations[cat] || 'Develop contingency plan; monitor indicators';
}

function findRiskOwner(risk) {
  // Find a stakeholder connected to this risk via INFLUENCES
  const edge = state.edges.find(e => e.target === risk.id && e.relation === 'INFLUENCES');
  if (edge) {
    const s = state.nodes.find(n => n.id === edge.source);
    if (s) return s.label;
  }
  return 'Risk Manager';
}

function estimateTimeline(phases) {
  const durations = phases.map(p => {
    const match = p.duration.match(/(\d+)-(\d+)/);
    if (match) return (parseInt(match[1]) + parseInt(match[2])) / 2;
    return 2;
  });

  const totalWeeks = durations.reduce((s, d) => s + d, 0);
  if (totalWeeks <= 4) return `${totalWeeks} weeks`;
  if (totalWeeks <= 8) return `${Math.ceil(totalWeeks / 2)} months`;
  return `${Math.ceil(totalWeeks / 4)} months`;
}


// ============================================================================
// 11. RENDERING FUNCTIONS
// ============================================================================

function renderSituationAssessment(analytics) {
  const el = document.getElementById('analysis-output');
  if (!el) return;

  const nc = analytics.nodeCounts;
  const ec = analytics.edgeCounts;
  const totalN = nc.total || 0;
  const totalE = ec.total || 0;

  // Power map — top 8 stakeholders by betweenness
  const topStakeholders = analytics.powerMap.slice(0, 8);
  let powerMapHtml = '';
  if (topStakeholders.length > 0) {
    powerMapHtml = `
      <div class="subsection">
        <h4>Power Map — Key Stakeholders</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Stakeholder</th><th>Influence</th><th>Interest</th><th>Position</th><th>Betweenness</th><th>Power Score</th></tr>
            </thead>
            <tbody>
              ${topStakeholders.map(s => `
                <tr>
                  <td>${escapeHtml(s.node.label)}</td>
                  <td><div class="score-bar"><span style="width:${(s.influence / 10) * 100}%"></span></div>${s.influence}/10</td>
                  <td><div class="score-bar"><span style="width:${(s.interest / 10) * 100}%"></span></div>${s.interest}/10</td>
                  <td><span class="badge-${s.position}">${s.position}</span></td>
                  <td>${s.betweenness.toFixed(3)}</td>
                  <td><strong>${s.powerScore.toFixed(3)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // Objective feasibility
  let feasibilityHtml = '';
  if (analytics.objectiveFeasibility.length > 0) {
    feasibilityHtml = `
      <div class="subsection">
        <h4>Objective Feasibility</h4>
        <div class="feasibility-bars">
          ${analytics.objectiveFeasibility.map(of => {
            const score = of.score;
            const color = score >= 0.65 ? '#28a745' : score >= 0.35 ? '#f0ad4e' : '#dc3545';
            const label = score >= 0.65 ? 'EXECUTE' : score >= 0.35 ? 'PREPARE' : 'REMEDIATE';
            return `
              <div class="feasibility-item">
                <div class="feasibility-label">
                  <span>${escapeHtml(of.objective.label)}</span>
                  <span class="feasibility-badge" style="background:${color}20;color:${color};">${label}</span>
                </div>
                <div class="feasibility-bar">
                  <div class="feasibility-fill" style="width:${score * 100}%;background:${color};"></div>
                </div>
                <div class="feasibility-detail">
                  <span>R:${of.feasibility.resource.toFixed(2)}</span>
                  <span>S:${of.feasibility.stakeholder.toFixed(2)}</span>
                  <span>Rk:${of.feasibility.risk.toFixed(2)}</span>
                  <span>D:${of.feasibility.dependency.toFixed(2)}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // Risk exposure
  let riskHtml = '';
  if (analytics.riskExposure.length > 0) {
    const topRisks = analytics.riskExposure.slice(0, 5);
    riskHtml = `
      <div class="subsection">
        <h4>Top Risk Exposures</h4>
        <div class="risk-cards">
          ${topRisks.map(r => {
            const exposureColor = r.score >= 49 ? '#dc3545' : r.score >= 25 ? '#f0ad4e' : '#28a745';
            return `
              <div class="risk-card" style="border-left: 3px solid ${exposureColor}">
                <div class="risk-header">
                  <strong>${escapeHtml(r.node.label)}</strong>
                  <span class="risk-cat">${r.node.riskCategory || 'operational'}</span>
                </div>
                <div class="risk-metrics">
                  <span>P: ${r.node.probability || 5}/10</span>
                  <span>I: ${r.node.impact || 5}/10</span>
                  <span style="color:${exposureColor}"><strong>Score: ${r.score}</strong></span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  el.innerHTML = `
    <div class="analysis-section">
      <div class="section-header">
        <h2>A. Situation Assessment</h2>
        <span class="section-badge badge-blue">Network Analysis</span>
      </div>
      <div class="section-content">
        <div class="metrics-row">
          <div class="metric-card">
            <div class="metric-value">${totalN}</div>
            <div class="metric-label">Total Nodes</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${totalE}</div>
            <div class="metric-label">Relationships</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${(analytics.networkDensity * 100).toFixed(1)}%</div>
            <div class="metric-label">Network Density</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${nc.STAKEHOLDER || 0}</div>
            <div class="metric-label">Stakeholders</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${nc.OBJECTIVE || 0}</div>
            <div class="metric-label">Objectives</div>
          </div>
          <div class="metric-card">
            <div class="metric-value">${nc.RISK || 0}</div>
            <div class="metric-label">Risks</div>
          </div>
        </div>
        ${powerMapHtml}
        ${feasibilityHtml}
        ${riskHtml}
      </div>
    </div>
  `;
}

function renderStrategicAnalysis(analytics) {
  const el = document.getElementById('analysis-output');
  if (!el) return;

  // Dependency chains
  let depHtml = '';
  if (analytics.dependencyChains.length > 0) {
    depHtml = `
      <div class="subsection">
        <h4>Dependency Chains</h4>
        ${analytics.dependencyChains.map(dc => `
          <div class="dep-chain">
            <div class="dep-header">
              <strong>${escapeHtml(dc.objective.label)}</strong>
              <span>Depth: ${dc.depth}</span>
              <span>Dependencies: ${dc.chain.length}</span>
            </div>
            ${dc.chain.length > 0 ? `
              <div class="dep-tree">
                ${dc.chain.map(c => `
                  <div class="dep-node" style="margin-left:${c.depth * 20}px">
                    <span class="node-dot" style="background:${NODE_COLORS[c.node.type]}"></span>
                    <span>${escapeHtml(c.node.label)}</span>
                    <span class="dep-type">${c.node.type}</span>
                  </div>
                `).join('')}
              </div>
            ` : '<p class="help-text">No dependencies defined for this objective.</p>'}
          </div>
        `).join('')}
      </div>
    `;
  }

  // Bottlenecks
  let bottleneckHtml = '';
  if (analytics.bottlenecks.length > 0) {
    bottleneckHtml = `
      <div class="subsection">
        <h4>Critical Bottlenecks</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Node</th><th>Type</th><th>Betweenness</th><th>Depth</th><th>Impact</th></tr>
            </thead>
            <tbody>
              ${analytics.bottlenecks.slice(0, 10).map(b => `
                <tr>
                  <td>${escapeHtml(b.node.label)}</td>
                  <td><span class="type-badge-sm" style="background:${NODE_COLORS[b.node.type]}20;color:${NODE_COLORS[b.node.type]};">${b.node.type}</span></td>
                  <td>${b.betweenness.toFixed(4)}</td>
                  <td>${b.depth}</td>
                  <td><span class="badge-${b.isDirectDependency ? 'high' : 'medium'}">${b.isDirectDependency ? 'Direct' : 'Transitive'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // Coalitions
  let coalitionHtml = '';
  if (analytics.coalitions.length > 0) {
    coalitionHtml = `
      <div class="subsection">
        <h4>Detected Coalitions</h4>
        ${analytics.coalitions.map((c, i) => `
          <div class="coalition-card">
            <div class="coalition-header">
              <strong>Coalition ${i + 1}</strong>
              <span>${c.size} members</span>
              <span>Avg Influence: ${c.avgInfluence.toFixed(1)}/10</span>
            </div>
            <div class="coalition-members">
              ${c.members.map(m => `
                <span class="member-chip" style="background:${NODE_COLORS.STAKEHOLDER}20;color:${NODE_COLORS.STAKEHOLDER};">
                  ${escapeHtml(m.label)} (${m.influence || 5})
                </span>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    coalitionHtml = `
      <div class="subsection">
        <h4>Detected Coalitions</h4>
        <p class="help-text">No ALIGNS_WITH relationships detected. Add alignment edges between stakeholders to detect coalitions.</p>
      </div>
    `;
  }

  // Vulnerability paths
  let vulnHtml = '';
  if (analytics.vulnerabilityPaths.length > 0) {
    vulnHtml = `
      <div class="subsection">
        <h4>Vulnerability Paths</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Risk</th><th>Target Objective</th><th>Path Length</th><th>Exposure Score</th></tr>
            </thead>
            <tbody>
              ${analytics.vulnerabilityPaths.slice(0, 10).map(vp => `
                <tr>
                  <td>${escapeHtml(vp.risk.label)}</td>
                  <td>${escapeHtml(vp.objective.label)}</td>
                  <td>${vp.path.length - 1} hops</td>
                  <td><strong style="color:${vp.exposureScore > 0.3 ? '#dc3545' : '#f0ad4e'}">${vp.exposureScore.toFixed(3)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // Resource gaps
  let gapHtml = '';
  if (analytics.resourceGaps.length > 0) {
    gapHtml = `
      <div class="subsection">
        <h4>Resource Gaps</h4>
        ${analytics.resourceGaps.map(rg => `
          <div class="gap-card">
            <div class="gap-header">
              <strong>${escapeHtml(rg.objective.label)}</strong>
              <span>Required: ${rg.requiredCount}</span>
              <span>Available: ${rg.availableCount}</span>
              <span style="color:${rg.shortfallCount > 0 ? '#dc3545' : '#28a745'}">Shortfall: ${rg.shortfallCount}</span>
            </div>
            ${rg.shortfall.length > 0 ? `
              <div class="gap-list">
                ${rg.shortfall.map(sf => `
                  <div class="gap-item">
                    <span>${escapeHtml(sf.resource.label)}</span>
                    <span>Available: ${sf.available}/10</span>
                    <span style="color:#dc3545">Gap: ${sf.gap}/10</span>
                  </div>
                `).join('')}
              </div>
            ` : '<p class="help-text">All required resources available.</p>'}
          </div>
        `).join('')}
      </div>
    `;
  }

  const section = document.createElement('div');
  section.className = 'analysis-section';
  section.innerHTML = `
    <div class="section-header">
      <h2>B. Strategic Analysis</h2>
      <span class="section-badge badge-green">Dependency &amp; Coalition Analysis</span>
    </div>
    <div class="section-content">
      ${depHtml}
      ${bottleneckHtml}
      ${coalitionHtml}
      ${vulnHtml}
      ${gapHtml}
    </div>
  `;
  el.appendChild(section);
}

function renderCOAs(coas) {
  const el = document.getElementById('analysis-output');
  if (!el) return;

  const section = document.createElement('div');
  section.className = 'analysis-section';

  let coasHtml = '';
  if (coas.length === 0) {
    coasHtml = '<p class="help-text">No objectives defined. Add OBJECTIVE nodes to generate courses of action.</p>';
  } else {
    coasHtml = coas.map(coa => {
      const score = coa.feasibility.score;
      const badgeColor = score >= 0.65 ? '#28a745' : score >= 0.35 ? '#f0ad4e' : '#dc3545';
      const badgeLabel = coa.type === 'PRIMARY' ? 'PRIMARY COA' : coa.type === 'PREPARATORY' ? 'PREPARATORY + PRIMARY' : 'REMEDIATION';

      // Prerequisites
      let prereqHtml = '';
      if (coa.prerequisites && coa.prerequisites.length > 0) {
        prereqHtml = `
          <div class="coa-subsection">
            <h5>Prerequisites</h5>
            <div class="prereq-list">
              ${coa.prerequisites.map(pr => `
                <div class="prereq-item">
                  <span class="prereq-status status-${pr.status}">${pr.status}</span>
                  <span>${escapeHtml(pr.node.label)}</span>
                  <span class="prereq-type">${pr.type}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      // Phases
      let phasesHtml = '';
      if (coa.phases && coa.phases.length > 0) {
        phasesHtml = `
          <div class="coa-subsection">
            <h5>Execution Phases</h5>
            ${coa.phases.map(ph => `
              <div class="phase-block">
                <div class="phase-header">
                  <span class="phase-num">${ph.number}</span>
                  <strong>${escapeHtml(ph.name)}</strong>
                  <span class="phase-duration">${ph.duration}</span>
                </div>
                <div class="phase-actions">
                  ${ph.actions.map(a => `<div class="phase-action">${a}</div>`).join('')}
                </div>
                ${ph.resources.length > 0 ? `<div class="phase-resources"><strong>Resources:</strong> ${ph.resources.map(r => escapeHtml(r)).join(', ')}</div>` : ''}
                ${ph.decisionPoint ? `<div class="phase-decision">Decision: ${ph.decisionPoint}</div>` : ''}
              </div>
            `).join('')}
          </div>
        `;
      }

      // Risks
      let risksHtml = '';
      if (coa.risks && coa.risks.length > 0) {
        risksHtml = `
          <div class="coa-subsection">
            <h5>Risk Mitigations</h5>
            <div class="table-wrap">
              <table class="data-table compact">
                <thead>
                  <tr><th>Risk</th><th>P</th><th>I</th><th>Mitigation</th><th>Owner</th></tr>
                </thead>
                <tbody>
                  ${coa.risks.map(r => `
                    <tr>
                      <td>${escapeHtml(r.risk)}</td>
                      <td>${r.probability}</td>
                      <td>${r.impact}</td>
                      <td>${escapeHtml(r.mitigation)}</td>
                      <td>${escapeHtml(r.owner)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // Decision points
      let decisionHtml = '';
      if (coa.decisionPoints && coa.decisionPoints.length > 0) {
        decisionHtml = `
          <div class="coa-subsection">
            <h5>Decision Points</h5>
            ${coa.decisionPoints.map(dp => `
              <div class="decision-block">
                <strong>${dp.phase}</strong>
                <p>${dp.criteria}</p>
                <p class="decision-gng">${dp.goNoGo}</p>
              </div>
            `).join('')}
          </div>
        `;
      }

      // Blockers (for remediation COAs)
      let blockersHtml = '';
      if (coa.blockers && coa.blockers.length > 0) {
        blockersHtml = `
          <div class="coa-subsection">
            <h5>Critical Blockers</h5>
            ${coa.blockers.map(b => `
              <div class="blocker-item" style="border-left: 3px solid ${b.priority === 'CRITICAL' ? '#dc3545' : b.priority === 'HIGH' ? '#f0ad4e' : '#c9a84c'}">
                <strong>[${b.priority}] ${b.type}</strong>
                <p>${b.description}</p>
              </div>
            `).join('')}
          </div>
        `;
      }

      // Stakeholders
      let stakeholderHtml = '';
      if (coa.stakeholders && coa.stakeholders.length > 0) {
        stakeholderHtml = `
          <div class="coa-subsection">
            <h5>Stakeholder Assignments</h5>
            <div class="stakeholder-chips">
              ${coa.stakeholders.map(s => `
                <span class="stakeholder-chip">
                  ${escapeHtml(s.who)} — ${s.role}
                  <span class="chip-pos pos-${s.engagement}">${s.engagement}</span>
                </span>
              `).join('')}
            </div>
          </div>
        `;
      }

      return `
        <div class="coa-card">
          <div class="coa-header" style="border-left: 4px solid ${badgeColor}">
            <div class="coa-title-row">
              <h4>${escapeHtml(coa.title)}</h4>
              <span class="coa-badge" style="background:${badgeColor}20;color:${badgeColor};">${badgeLabel}</span>
            </div>
            <div class="coa-meta">
              <span>Feasibility: <strong>${(score * 100).toFixed(1)}%</strong></span>
              <span>R:${(coa.feasibility.resource * 100).toFixed(0)}% S:${(coa.feasibility.stakeholder * 100).toFixed(0)}% Rk:${(coa.feasibility.risk * 100).toFixed(0)}% D:${(coa.feasibility.dependency * 100).toFixed(0)}%</span>
              <span>Timeline: ${coa.timeline}</span>
            </div>
          </div>
          <div class="coa-body">
            ${prereqHtml}
            ${phasesHtml}
            ${risksHtml}
            ${decisionHtml}
            ${blockersHtml}
            ${stakeholderHtml}
          </div>
        </div>
      `;
    }).join('');
  }

  section.innerHTML = `
    <div class="section-header">
      <h2>C. Courses of Action</h2>
      <span class="section-badge badge-purple">Strategic Recommendations</span>
    </div>
    <div class="section-content">
      ${coasHtml}
    </div>
  `;
  el.appendChild(section);
}

function renderRiskRegister(analytics) {
  const el = document.getElementById('analysis-output');
  if (!el) return;

  const risks = analytics.riskExposure;
  if (risks.length === 0) return;

  const section = document.createElement('div');
  section.className = 'analysis-section';
  section.innerHTML = `
    <div class="section-header">
      <h2>D. Risk Register</h2>
      <span class="section-badge badge-red">Full Risk Inventory</span>
    </div>
    <div class="section-content">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Risk</th>
              <th>Category</th>
              <th>Probability</th>
              <th>Impact</th>
              <th>Score</th>
              <th>Mitigation Strategy</th>
              <th>Owner</th>
            </tr>
          </thead>
          <tbody>
            ${risks.map(r => {
              const score = r.score;
              const scoreColor = score >= 49 ? '#dc3545' : score >= 25 ? '#f0ad4e' : '#28a745';
              const mitigations = {
                political: 'Engage government affairs team',
                market: 'Diversify market position',
                operational: 'Implement redundant controls',
                financial: 'Secure contingency funding',
                legal: 'Engage legal counsel',
                regulatory: 'Proactive regulatory engagement'
              };
              return `
                <tr>
                  <td>${escapeHtml(r.node.label)}</td>
                  <td>${r.node.riskCategory || 'operational'}</td>
                  <td>${r.node.probability || 5}/10</td>
                  <td>${r.node.impact || 5}/10</td>
                  <td style="color:${scoreColor}"><strong>${score}</strong></td>
                  <td>${mitigations[r.node.riskCategory || 'operational'] || 'Develop contingency plan'}</td>
                  <td>${findRiskOwner(r.node)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  el.appendChild(section);
}

function renderExecutionDashboard(analytics) {
  const el = document.getElementById('analysis-output');
  if (!el) return;

  // Actions status summary
  const actions = state.nodes.filter(n => n.type === 'ACTION');
  if (actions.length === 0) return;

  const statusCounts = { planned: 0, active: 0, completed: 0 };
  actions.forEach(a => {
    const s = a.status || 'planned';
    if (statusCounts[s] !== undefined) statusCounts[s]++;
  });

  const section = document.createElement('div');
  section.className = 'analysis-section';
  section.innerHTML = `
    <div class="section-header">
      <h2>E. Execution Dashboard</h2>
      <span class="section-badge badge-blue">Action Tracking</span>
    </div>
    <div class="section-content">
      <div class="metrics-row">
        <div class="metric-card">
          <div class="metric-value" style="color:#f0ad4e">${statusCounts.planned}</div>
          <div class="metric-label">Planned</div>
        </div>
        <div class="metric-card">
          <div class="metric-value" style="color:#4a9eff">${statusCounts.active}</div>
          <div class="metric-label">Active</div>
        </div>
        <div class="metric-card">
          <div class="metric-value" style="color:#28a745">${statusCounts.completed}</div>
          <div class="metric-label">Completed</div>
        </div>
        <div class="metric-card">
          <div class="metric-value">${actions.length}</div>
          <div class="metric-label">Total Actions</div>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Action</th><th>Effort</th><th>Status</th><th>Progress</th></tr>
          </thead>
          <tbody>
            ${actions.map(a => {
              const statusColor = a.status === 'completed' ? '#28a745' : a.status === 'active' ? '#4a9eff' : '#f0ad4e';
              return `
                <tr>
                  <td>${escapeHtml(a.label)}</td>
                  <td><div class="score-bar"><span style="width:${(a.effort || 5) * 10}%"></span></div>${a.effort || 5}/10</td>
                  <td><span class="badge-${a.status || 'planned'}">${a.status || 'planned'}</span></td>
                  <td><span style="color:${statusColor}">${a.status === 'completed' ? 'Done' : a.status === 'active' ? 'In Progress' : 'Pending'}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  el.appendChild(section);
}

function renderAnalyticsPanel(analytics) {
  const el = document.getElementById('analytics-content');
  if (!el) return;

  // Centrality rankings
  let centralityHtml = '';
  const centNodes = Object.values(analytics.centralities)
    .sort((a, b) => b.betweenness - a.betweenness)
    .slice(0, 10);

  if (centNodes.length > 0) {
    centralityHtml = `
      <div class="panel-subsection">
        <h5>Centrality Rankings (by Betweenness)</h5>
        <div class="table-wrap">
          <table class="data-table compact">
            <thead>
              <tr><th>#</th><th>Node</th><th>Betweenness</th><th>Closeness</th><th>Eigenvector</th></tr>
            </thead>
            <tbody>
              ${centNodes.map((c, i) => `
                <tr>
                  <td>${i + 1}</td>
                  <td>${escapeHtml(c.node.label)}</td>
                  <td>${c.betweenness.toFixed(4)}</td>
                  <td>${c.closeness.toFixed(4)}</td>
                  <td>${c.eigenvector.toFixed(4)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // Critical path summary
  let criticalHtml = '';
  if (analytics.criticalPaths.length > 0) {
    criticalHtml = `
      <div class="panel-subsection">
        <h5>Critical Path Summary</h5>
        ${analytics.criticalPaths.map(cp => `
          <div class="critical-item">
            <strong>${escapeHtml(cp.objective.label)}</strong>
            <span>Path Length: ${cp.criticalPathLength}</span>
            <span>Critical Nodes: ${cp.criticalPathNodes.length}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  // Resource gaps
  let gapHtml = '';
  if (analytics.resourceGaps.length > 0) {
    const totalShortfall = analytics.resourceGaps.reduce((s, g) => s + g.shortfallCount, 0);
    gapHtml = `
      <div class="panel-subsection">
        <h5>Resource Gaps</h5>
        <p>Total shortfalls: <strong style="color:${totalShortfall > 0 ? '#dc3545' : '#28a745'}">${totalShortfall}</strong></p>
        ${analytics.resourceGaps.map(g => `
          <div class="panel-gap">
            <span>${escapeHtml(g.objective.label)}</span>
            <span style="color:${g.shortfallCount > 0 ? '#dc3545' : '#28a745'}">
              ${g.availableCount}/${g.requiredCount} resources
            </span>
          </div>
        `).join('')}
      </div>
    `;
  }

  // Feasibility summary
  let feasHtml = '';
  if (analytics.objectiveFeasibility.length > 0) {
    feasHtml = `
      <div class="panel-subsection">
        <h5>Feasibility Summary</h5>
        ${analytics.objectiveFeasibility.map(of => {
          const s = of.score;
          const color = s >= 0.65 ? '#28a745' : s >= 0.35 ? '#f0ad4e' : '#dc3545';
          return `
            <div class="panel-feasibility">
              <span>${escapeHtml(of.objective.label)}</span>
              <span style="color:${color}"><strong>${(s * 100).toFixed(1)}%</strong></span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  el.innerHTML = centralityHtml + criticalHtml + gapHtml + feasHtml;
}


// ============================================================================
// 12. PDF EXPORT
// ============================================================================

function exportToPDF() {
  if (!state.generatedPlan) {
    showToast('Run analysis first', 'error');
    return;
  }

  const { jsPDF } = window.jspdf;
  if (!jsPDF) {
    showToast('PDF library not loaded', 'error');
    return;
  }

  const doc = new jsPDF();
  const opName = state.operationName;
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const analytics = state.analytics;

  const headerColor = [26, 54, 93];
  const lineColor = [26, 54, 93];
  const grayText = [60, 60, 60];
  const lightGray = [248, 249, 250];

  // --- Page 1: Cover ---
  doc.setFillColor(headerColor[0], headerColor[1], headerColor[2]);
  doc.rect(0, 0, 210, 45, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('STRATEGIC ANALYSIS DOSSIER', 105, 22, { align: 'center' });
  doc.setFontSize(13);
  doc.setFont('helvetica', 'normal');
  doc.text('Cognitive Synthesis Engine v2.0', 105, 34, { align: 'center' });

  doc.setTextColor(80, 80, 80);
  doc.setFontSize(11);
  doc.text(`Operation: ${opName}`, 105, 65, { align: 'center' });
  doc.text(`Date: ${today}`, 105, 73, { align: 'center' });
  doc.text('Analyst: [Redacted]', 105, 81, { align: 'center' });
  doc.text('Classification: OPERATIONAL', 105, 89, { align: 'center' });

  // Network summary on cover
  if (analytics) {
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('Network Summary', 105, 105, { align: 'center' });
    doc.text(`Nodes: ${analytics.nodeCounts.total || 0} | Edges: ${analytics.edgeCounts.total || 0} | Density: ${((analytics.networkDensity || 0) * 100).toFixed(1)}%`, 105, 112, { align: 'center' });
    doc.text(`Objectives: ${analytics.nodeCounts.OBJECTIVE || 0} | Stakeholders: ${analytics.nodeCounts.STAKEHOLDER || 0} | Risks: ${analytics.nodeCounts.RISK || 0}`, 105, 119, { align: 'center' });
  }

  // --- Page 2: Executive Summary ---
  doc.addPage();
  addPDFSectionHeader(doc, 'Executive Summary', headerColor);

  const summary = buildExecutiveSummary(analytics);
  doc.setFontSize(10);
  doc.setTextColor(grayText[0], grayText[1], grayText[2]);
  doc.setFont('helvetica', 'normal');

  const lines = doc.splitTextToSize(summary, 178);
  doc.text(lines, 14, 35);

  // Key findings box
  const findingsY = 35 + (lines.length * 5) + 10;
  if (findingsY < 270) {
    doc.setFillColor(lightGray[0], lightGray[1], lightGray[2]);
    doc.rect(14, findingsY, 182, 50, 'F');
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
    doc.text('Key Findings:', 18, findingsY + 8);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(grayText[0], grayText[1], grayText[2]);

    const findings = buildKeyFindings(analytics);
    findings.forEach((f, i) => {
      doc.text(`\u2022 ${f}`, 18, findingsY + 18 + (i * 6));
    });
  }

  // --- Page 3+: Situation Assessment ---
  doc.addPage();
  addPDFSectionHeader(doc, 'A. Situation Assessment', headerColor);

  // Network metrics table
  if (analytics) {
    const metricsBody = [
      ['Total Nodes', String(analytics.nodeCounts.total || 0)],
      ['Total Relationships', String(analytics.edgeCounts.total || 0)],
      ['Network Density', `${((analytics.networkDensity || 0) * 100).toFixed(1)}%`],
      ['Stakeholders', String(analytics.nodeCounts.STAKEHOLDER || 0)],
      ['Objectives', String(analytics.nodeCounts.OBJECTIVE || 0)],
      ['Resources', String(analytics.nodeCounts.RESOURCE || 0)],
      ['Risks', String(analytics.nodeCounts.RISK || 0)],
      ['Actions', String(analytics.nodeCounts.ACTION || 0)]
    ];

    if (typeof doc.autoTable === 'function') {
      doc.autoTable({
        startY: 30,
        head: [['Metric', 'Value']],
        body: metricsBody,
        theme: 'grid',
        headStyles: { fillColor: headerColor, textColor: 255, fontSize: 10 },
        bodyStyles: { fontSize: 9, textColor: grayText },
        alternateRowStyles: { fillColor: lightGray },
        margin: { left: 14, right: 14 },
        tableWidth: 90
      });

      // Power map table
      if (analytics.powerMap.length > 0) {
        const lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : 80;
        if (lastY < 200) {
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
          doc.text('Power Map', 14, lastY + 12);

          const powerBody = analytics.powerMap.slice(0, 8).map(s => [
            s.node.label,
            String(s.influence),
            String(s.interest),
            s.position,
            s.betweenness.toFixed(3),
            s.powerScore.toFixed(3)
          ]);

          doc.autoTable({
            startY: lastY + 16,
            head: [['Stakeholder', 'Influence', 'Interest', 'Position', 'Betweenness', 'Power']],
            body: powerBody,
            theme: 'grid',
            headStyles: { fillColor: headerColor, textColor: 255, fontSize: 9 },
            bodyStyles: { fontSize: 8, textColor: grayText },
            alternateRowStyles: { fillColor: lightGray },
            margin: { left: 14, right: 14 }
          });
        }
      }
    }
  }

  // --- Strategic Analysis ---
  doc.addPage();
  addPDFSectionHeader(doc, 'B. Strategic Analysis', headerColor);

  if (analytics) {
    // Dependency chains
    if (analytics.dependencyChains.length > 0) {
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
      doc.text('Dependency Chains', 14, 30);

      let yPos = 36;
      analytics.dependencyChains.forEach(dc => {
        if (yPos > 250) { doc.addPage(); yPos = 20; }
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(grayText[0], grayText[1], grayText[2]);
        doc.text(`${dc.objective.label} — Depth: ${dc.depth}, Dependencies: ${dc.chain.length}`, 14, yPos);
        yPos += 6;

        doc.setFont('helvetica', 'normal');
        dc.chain.slice(0, 6).forEach(c => {
          if (yPos > 270) { doc.addPage(); yPos = 20; }
          const indent = c.depth * 4;
          doc.text(`${'  '.repeat(c.depth)}\u251C ${c.node.label} (${c.node.type})`, 14 + indent, yPos);
          yPos += 5;
        });
        yPos += 4;
      });
    }

    // Bottlenecks
    if (analytics.bottlenecks.length > 0 && typeof doc.autoTable === 'function') {
      const lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : yPos;
      if (lastY < 220) {
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
        doc.text('Critical Bottlenecks', 14, lastY + 12);

        const botBody = analytics.bottlenecks.slice(0, 8).map(b => [
          b.node.label,
          b.node.type,
          b.betweenness.toFixed(4),
          String(b.depth),
          b.isDirectDependency ? 'Direct' : 'Transitive'
        ]);

        doc.autoTable({
          startY: lastY + 16,
          head: [['Node', 'Type', 'Betweenness', 'Depth', 'Impact']],
          body: botBody,
          theme: 'grid',
          headStyles: { fillColor: headerColor, textColor: 255, fontSize: 9 },
          bodyStyles: { fontSize: 8, textColor: grayText },
          alternateRowStyles: { fillColor: lightGray },
          margin: { left: 14, right: 14 }
        });
      }
    }

    // Coalitions
    if (analytics.coalitions.length > 0) {
      const lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : 140;
      if (lastY < 230) {
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
        doc.text('Detected Coalitions', 14, lastY + 12);

        let cy = lastY + 18;
        analytics.coalitions.forEach((c, i) => {
          if (cy > 270) { doc.addPage(); cy = 20; }
          doc.setFontSize(9);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(grayText[0], grayText[1], grayText[2]);
          doc.text(`Coalition ${i + 1}: ${c.size} members, Avg Influence ${c.avgInfluence.toFixed(1)}/10`, 14, cy);
          cy += 5;
          doc.setFont('helvetica', 'normal');
          doc.text(`Members: ${c.members.map(m => m.label).join(', ')}`, 14, cy);
          cy += 8;
        });
      }
    }
  }

  // --- Courses of Action ---
  doc.addPage();
  addPDFSectionHeader(doc, 'C. Courses of Action', headerColor);

  if (state.generatedPlan && state.generatedPlan.length > 0) {
    state.generatedPlan.forEach((coa, idx) => {
      if (idx > 0) doc.addPage();

      const score = coa.feasibility.score;
      const badgeText = coa.type === 'PRIMARY' ? 'PRIMARY' : coa.type === 'PREPARATORY' ? 'PREPARATORY' : 'REMEDIATION';

      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
      doc.text(`${coa.id}: ${coa.title}`, 14, 30);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(grayText[0], grayText[1], grayText[2]);
      doc.text(`Type: ${badgeText} | Feasibility: ${(score * 100).toFixed(1)}% | Timeline: ${coa.timeline}`, 14, 38);

      // Feasibility breakdown
      doc.setFontSize(9);
      doc.text(`Resource: ${(coa.feasibility.resource * 100).toFixed(0)}% | Stakeholder: ${(coa.feasibility.stakeholder * 100).toFixed(0)}% | Risk: ${(coa.feasibility.risk * 100).toFixed(0)}% | Dependency: ${(coa.feasibility.dependency * 100).toFixed(0)}%`, 14, 44);

      // Phases
      if (coa.phases && coa.phases.length > 0 && typeof doc.autoTable === 'function') {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
        doc.text('Execution Phases', 14, 54);

        const phaseBody = coa.phases.map(ph => [
          String(ph.number),
          ph.name,
          ph.actions.join('; '),
          ph.duration,
          ph.decisionPoint || 'N/A'
        ]);

        doc.autoTable({
          startY: 58,
          head: [['#', 'Phase', 'Actions', 'Duration', 'Decision Point']],
          body: phaseBody,
          theme: 'grid',
          headStyles: { fillColor: headerColor, textColor: 255, fontSize: 8 },
          bodyStyles: { fontSize: 7, textColor: grayText },
          alternateRowStyles: { fillColor: lightGray },
          margin: { left: 14, right: 14 },
          styles: { overflow: 'linebreak', cellWidth: 'auto' },
          columnStyles: {
            0: { cellWidth: 10 },
            1: { cellWidth: 30 },
            2: { cellWidth: 80 },
            3: { cellWidth: 25 },
            4: { cellWidth: 'auto' }
          }
        });
      }

      // Risks
      if (coa.risks && coa.risks.length > 0 && typeof doc.autoTable === 'function') {
        const lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : 120;
        if (lastY < 230) {
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
          doc.text('Risk Mitigations', 14, lastY + 12);

          const riskBody = coa.risks.map(r => [
            r.risk,
            String(r.probability),
            String(r.impact),
            r.mitigation,
            r.owner
          ]);

          doc.autoTable({
            startY: lastY + 16,
            head: [['Risk', 'P', 'I', 'Mitigation', 'Owner']],
            body: riskBody,
            theme: 'grid',
            headStyles: { fillColor: headerColor, textColor: 255, fontSize: 8 },
            bodyStyles: { fontSize: 7, textColor: grayText },
            alternateRowStyles: { fillColor: lightGray },
            margin: { left: 14, right: 14 },
            styles: { overflow: 'linebreak' }
          });
        }
      }

      // Blockers for remediation
      if (coa.blockers && coa.blockers.length > 0) {
        const lastY = doc.lastAutoTable ? doc.lastAutoTable.finalY : 180;
        if (lastY < 240) {
          doc.setFontSize(10);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(headerColor[0], headerColor[1], headerColor[2]);
          doc.text('Critical Blockers', 14, lastY + 12);

          let by = lastY + 18;
          coa.blockers.forEach(b => {
            if (by > 270) return;
            doc.setFontSize(8);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(grayText[0], grayText[1], grayText[2]);
            doc.text(`[${b.priority}] ${b.type}`, 14, by);
            by += 5;
            doc.setFont('helvetica', 'normal');
            doc.text(b.description, 14, by);
            by += 8;
          });
        }
      }
    });
  } else {
    doc.setFontSize(10);
    doc.setTextColor(grayText[0], grayText[1], grayText[2]);
    doc.text('No courses of action generated.', 14, 30);
  }

  // --- Risk Register ---
  doc.addPage();
  addPDFSectionHeader(doc, 'D. Risk Register', headerColor);

  if (analytics && analytics.riskExposure.length > 0 && typeof doc.autoTable === 'function') {
    const riskBody = analytics.riskExposure.map(r => [
      r.node.label,
      r.node.riskCategory || 'operational',
      String(r.node.probability || 5),
      String(r.node.impact || 5),
      String(r.score),
      generateMitigationForPDF(r.node),
      findRiskOwner(r.node)
    ]);

    doc.autoTable({
      startY: 30,
      head: [['Risk', 'Category', 'Prob', 'Impact', 'Score', 'Mitigation', 'Owner']],
      body: riskBody,
      theme: 'grid',
      headStyles: { fillColor: headerColor, textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8, textColor: grayText },
      alternateRowStyles: { fillColor: lightGray },
      margin: { left: 14, right: 14 },
      styles: { overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: 25 },
        2: { cellWidth: 12 },
        3: { cellWidth: 12 },
        4: { cellWidth: 12 },
        5: { cellWidth: 55 },
        6: { cellWidth: 'auto' }
      }
    });
  }

  // --- Stakeholder Map ---
  doc.addPage();
  addPDFSectionHeader(doc, 'E. Stakeholder Engagement Map', headerColor);

  const stakeholders = state.nodes.filter(n => n.type === 'STAKEHOLDER');
  if (stakeholders.length > 0 && typeof doc.autoTable === 'function') {
    const stakeBody = stakeholders.map(s => [
      s.label,
      String(s.influence || 5),
      String(s.interest || 5),
      s.position || 'unknown',
      getEngagementStrategy(s)
    ]);

    doc.autoTable({
      startY: 30,
      head: [['Stakeholder', 'Influence', 'Interest', 'Position', 'Engagement Strategy']],
      body: stakeBody,
      theme: 'grid',
      headStyles: { fillColor: headerColor, textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8, textColor: grayText },
      alternateRowStyles: { fillColor: lightGray },
      margin: { left: 14, right: 14 },
      styles: { overflow: 'linebreak' }
    });
  } else if (stakeholders.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(grayText[0], grayText[1], grayText[2]);
    doc.text('No stakeholders defined in the operation.', 14, 30);
  }

  // --- Centrality Analysis ---
  doc.addPage();
  addPDFSectionHeader(doc, 'F. Network Centrality Analysis', headerColor);

  if (analytics && typeof doc.autoTable === 'function') {
    const centEntries = Object.values(analytics.centralities)
      .sort((a, b) => b.betweenness - a.betweenness)
      .slice(0, 15);

    if (centEntries.length > 0) {
      const centBody = centEntries.map(c => [
        c.node.label,
        c.node.type,
        c.degree.degree.toString(),
        c.betweenness.toFixed(4),
        c.closeness.toFixed(4),
        c.eigenvector.toFixed(4)
      ]);

      doc.autoTable({
        startY: 30,
        head: [['Node', 'Type', 'Degree', 'Betweenness', 'Closeness', 'Eigenvector']],
        body: centBody,
        theme: 'grid',
        headStyles: { fillColor: headerColor, textColor: 255, fontSize: 9 },
        bodyStyles: { fontSize: 8, textColor: grayText },
        alternateRowStyles: { fillColor: lightGray },
        margin: { left: 14, right: 14 }
      });
    }
  }

  // Footer on all pages
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`CSE v2.0 | ${opName} | Page ${i} of ${totalPages}`, 105, 287, { align: 'center' });
  }

  doc.save(`cse_dossier_${opName.replace(/\s+/g, '_').toLowerCase()}.pdf`);
  showToast('Dossier exported', 'success');
}

function addPDFSectionHeader(doc, title, color) {
  doc.setFontSize(14);
  doc.setTextColor(color[0], color[1], color[2]);
  doc.setFont('helvetica', 'bold');
  doc.text(title, 14, 20);
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(0.5);
  doc.line(14, 23, 196, 23);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
}

function buildExecutiveSummary(analytics) {
  if (!analytics) return 'No analysis data available.';

  let text = `This strategic analysis dossier for "${state.operationName}" examines a network of ${analytics.nodeCounts.total || 0} nodes `;
  text += `connected by ${analytics.edgeCounts.total || 0} relationships (density: ${((analytics.networkDensity || 0) * 100).toFixed(1)}%). `;

  const objCount = analytics.nodeCounts.OBJECTIVE || 0;
  if (objCount > 0) {
    const feasible = analytics.objectiveFeasibility.filter(of => of.score >= 0.65).length;
    const prep = analytics.objectiveFeasibility.filter(of => of.score >= 0.35 && of.score < 0.65).length;
    const rem = analytics.objectiveFeasibility.filter(of => of.score < 0.35).length;
    text += `Of ${objCount} objective${objCount > 1 ? 's' : ''}, ${feasible} ${feasible === 1 ? 'is' : 'are'} ready for direct execution, `;
    text += `${prep} require${prep === 1 ? 's' : ''} preparatory work, and ${rem} need${rem === 1 ? 's' : ''} remediation before proceeding. `;
  }

  const riskCount = analytics.nodeCounts.RISK || 0;
  if (riskCount > 0) {
    const topRisk = analytics.riskExposure[0];
    text += `The highest risk exposure is "${topRisk ? topRisk.node.label : 'N/A'}" with a composite score of ${topRisk ? topRisk.score : 'N/A'}. `;
  }

  if (analytics.coalitions.length > 0) {
    text += `${analytics.coalitions.length} stakeholder coalition${analytics.coalitions.length > 1 ? 's' : ''} detected. `;
  }

  if (analytics.bottlenecks.length > 0) {
    text += `${analytics.bottlenecks.length} critical bottleneck${analytics.bottlenecks.length > 1 ? 's' : ''} identified that could impede progress. `;
  }

  return text;
}

function buildKeyFindings(analytics) {
  const findings = [];

  if (!analytics) return ['No analysis data available.'];

  const feasible = analytics.objectiveFeasibility.filter(of => of.score >= 0.65);
  if (feasible.length > 0) {
    findings.push(`${feasible.length} objective(s) ready for direct execution`);
  }

  const topBottleneck = analytics.bottlenecks[0];
  if (topBottleneck) {
    findings.push(`Primary bottleneck: ${topBottleneck.node.label} (betweenness: ${topBottleneck.betweenness.toFixed(3)})`);
  }

  if (analytics.coalitions.length > 0) {
    const largest = analytics.coalitions[0];
    findings.push(`Largest coalition: ${largest.size} members with combined influence ${largest.influenceSum}`);
  }

  const topRisk = analytics.riskExposure[0];
  if (topRisk) {
    findings.push(`Highest risk: ${topRisk.node.label} (score: ${topRisk.score})`);
  }

  const gaps = analytics.resourceGaps.filter(g => g.shortfallCount > 0);
  if (gaps.length > 0) {
    findings.push(`${gaps.length} objective(s) have resource shortfalls`);
  }

  if (findings.length === 0) findings.push('Analysis complete. Review detailed sections for more information.');
  return findings;
}

function generateMitigationForPDF(riskNode) {
  const cat = riskNode.riskCategory || 'operational';
  const mitigations = {
    political: 'Engage government affairs; build legislative relationships; monitor policy changes',
    market: 'Diversify market exposure; strengthen competitive positioning; customer retention programs',
    operational: 'Implement redundant processes; strengthen controls; cross-train personnel',
    financial: 'Secure contingency funding; hedge exposure; diversify revenue streams',
    legal: 'Engage legal counsel; review compliance framework; document everything',
    regulatory: 'Proactive regulatory engagement; compliance audit; industry working groups'
  };
  return mitigations[cat] || 'Develop contingency plan; monitor leading indicators';
}

function getEngagementStrategy(stakeholder) {
  const inf = stakeholder.influence || 5;
  const intr = stakeholder.interest || 5;
  const pos = stakeholder.position || 'unknown';

  if (pos === 'ally' && inf >= 7) return 'Key partner — leverage actively';
  if (pos === 'ally') return 'Supporter — maintain engagement';
  if (pos === 'adversary' && inf >= 7) return 'Critical adversary — intensive management required';
  if (pos === 'adversary') return 'Opposition — monitor and neutralize';
  if (inf >= 7 && intr >= 7) return 'Key player — engage closely';
  if (inf >= 7) return 'Powerful but low interest — keep satisfied';
  if (intr >= 7) return 'High interest, low power — keep informed';
  return 'Monitor — low priority';
}


// ============================================================================
// 13. TEMPLATES
// ============================================================================

const TEMPLATES = {
  'market-entry': {
    operationName: 'Market Entry Strategy',
    nodes: [
      { id: 'n_t1', type: 'STAKEHOLDER', label: 'Target Market Segment', influence: 9, interest: 7, position: 'neutral' },
      { id: 'n_t2', type: 'STAKEHOLDER', label: 'Regulatory Body', influence: 8, interest: 6, position: 'neutral' },
      { id: 'n_t3', type: 'STAKEHOLDER', label: 'Competitor A (Incumbent)', influence: 9, interest: 9, position: 'adversary' },
      { id: 'n_t4', type: 'STAKEHOLDER', label: 'Local Distribution Partner', influence: 6, interest: 8, position: 'ally' },
      { id: 'n_t5', type: 'STAKEHOLDER', label: 'Industry Association', influence: 5, interest: 5, position: 'neutral' },
      { id: 'n_t6', type: 'RESOURCE', label: 'R&D Budget', resourceType: 'financial', availability: 7 },
      { id: 'n_t7', type: 'RESOURCE', label: 'Market Research Data', resourceType: 'intellectual', availability: 6 },
      { id: 'n_t8', type: 'RESOURCE', label: 'Local Sales Team', resourceType: 'human', availability: 4 },
      { id: 'n_t9', type: 'OBJECTIVE', label: 'Obtain Market Entry Permit', priority: 'critical', timeframe: 'Q2 2025' },
      { id: 'n_t10', type: 'OBJECTIVE', label: 'Achieve 15% Market Share', priority: 'high', timeframe: 'Q4 2025' },
      { id: 'n_t11', type: 'OBJECTIVE', label: 'Establish Local Presence', priority: 'high', timeframe: 'Q3 2025' },
      { id: 'n_t12', type: 'RISK', label: 'Regulatory Approval Delay', probability: 6, impact: 8, riskCategory: 'regulatory' },
      { id: 'n_t13', type: 'RISK', label: 'Competitive Price War', probability: 7, impact: 7, riskCategory: 'market' },
      { id: 'n_t14', type: 'RISK', label: 'Cultural Market Mismatch', probability: 5, impact: 6, riskCategory: 'market' },
      { id: 'n_t15', type: 'ACTION', label: 'Submit Regulatory Application', effort: 8, status: 'planned' },
      { id: 'n_t16', type: 'ACTION', label: 'Localize Product Offering', effort: 7, status: 'planned' },
      { id: 'n_t17', type: 'ACTION', label: 'Hire Local Sales Force', effort: 6, status: 'planned' }
    ],
    edges: [
      { id: 'e_t1', source: 'n_t6', target: 'n_t9', relation: 'REQUIRES' },
      { id: 'e_t2', source: 'n_t15', target: 'n_t9', relation: 'DEPENDS_ON' },
      { id: 'e_t3', source: 'n_t4', target: 'n_t9', relation: 'INFLUENCES' },
      { id: 'e_t4', source: 'n_t9', target: 'n_t11', relation: 'DEPENDS_ON' },
      { id: 'e_t5', source: 'n_t11', target: 'n_t10', relation: 'DEPENDS_ON' },
      { id: 'e_t6', source: 'n_t16', target: 'n_t11', relation: 'DEPENDS_ON' },
      { id: 'e_t7', source: 'n_t17', target: 'n_t10', relation: 'DEPENDS_ON' },
      { id: 'e_t8', source: 'n_t8', target: 'n_t17', relation: 'REQUIRES' },
      { id: 'e_t9', source: 'n_t7', target: 'n_t16', relation: 'REQUIRES' },
      { id: 'e_t10', source: 'n_t3', target: 'n_t10', relation: 'CONFLICTS_WITH' },
      { id: 'e_t11', source: 'n_t3', target: 'n_t13', relation: 'INFLUENCES' },
      { id: 'e_t12', source: 'n_t2', target: 'n_t12', relation: 'INFLUENCES' },
      { id: 'e_t13', source: 'n_t12', target: 'n_t9', relation: 'CONFLICTS_WITH' },
      { id: 'e_t14', source: 'n_t13', target: 'n_t10', relation: 'CONFLICTS_WITH' },
      { id: 'e_t15', source: 'n_t4', target: 'n_t5', relation: 'ALIGNS_WITH' },
      { id: 'e_t16', source: 'n_t1', target: 'n_t11', relation: 'INFLUENCES' }
    ]
  },

  'ma-integration': {
    operationName: 'M&A Integration',
    nodes: [
      { id: 'n_m1', type: 'STAKEHOLDER', label: 'Acquirer CEO', influence: 10, interest: 10, position: 'ally' },
      { id: 'n_m2', type: 'STAKEHOLDER', label: 'Target CEO', influence: 8, interest: 9, position: 'neutral' },
      { id: 'n_m3', type: 'STAKEHOLDER', label: 'Integration Team Lead', influence: 7, interest: 9, position: 'ally' },
      { id: 'n_m4', type: 'STAKEHOLDER', label: 'Legal Counsel', influence: 6, interest: 8, position: 'ally' },
      { id: 'n_m5', type: 'STAKEHOLDER', label: 'Antitrust Regulator', influence: 9, interest: 7, position: 'neutral' },
      { id: 'n_m6', type: 'STAKEHOLDER', label: 'Target Employee Union', influence: 6, interest: 8, position: 'neutral' },
      { id: 'n_m7', type: 'RESOURCE', label: 'Cash Reserves', resourceType: 'financial', availability: 8 },
      { id: 'n_m8', type: 'RESOURCE', label: 'IP Portfolio', resourceType: 'intellectual', availability: 7 },
      { id: 'n_m9', type: 'RESOURCE', label: 'Integration Budget', resourceType: 'financial', availability: 6 },
      { id: 'n_m10', type: 'OBJECTIVE', label: 'Deal Closure', priority: 'critical', timeframe: 'Q2 2025' },
      { id: 'n_m11', type: 'OBJECTIVE', label: 'System Integration', priority: 'high', timeframe: 'Q4 2025' },
      { id: 'n_m12', type: 'OBJECTIVE', label: 'Cultural Alignment', priority: 'medium', timeframe: 'Q1 2026' },
      { id: 'n_m13', type: 'RISK', label: 'Regulatory Block', probability: 5, impact: 10, riskCategory: 'regulatory' },
      { id: 'n_m14', type: 'RISK', label: 'Culture Clash', probability: 7, impact: 6, riskCategory: 'operational' },
      { id: 'n_m15', type: 'RISK', label: 'Key Talent Exodus', probability: 6, impact: 8, riskCategory: 'operational' },
      { id: 'n_m16', type: 'ACTION', label: 'Due Diligence', effort: 9, status: 'active' },
      { id: 'n_m17', type: 'ACTION', label: 'Contract Negotiation', effort: 8, status: 'planned' },
      { id: 'n_m18', type: 'ACTION', label: 'Systems Migration', effort: 9, status: 'planned' }
    ],
    edges: [
      { id: 'e_m1', source: 'n_m7', target: 'n_m10', relation: 'REQUIRES' },
      { id: 'e_m2', source: 'n_m8', target: 'n_m10', relation: 'REQUIRES' },
      { id: 'e_m3', source: 'n_m16', target: 'n_m10', relation: 'DEPENDS_ON' },
      { id: 'e_m4', source: 'n_m17', target: 'n_m10', relation: 'DEPENDS_ON' },
      { id: 'e_m5', source: 'n_m10', target: 'n_m11', relation: 'DEPENDS_ON' },
      { id: 'e_m6', source: 'n_m18', target: 'n_m11', relation: 'DEPENDS_ON' },
      { id: 'e_m7', source: 'n_m9', target: 'n_m18', relation: 'REQUIRES' },
      { id: 'e_m8', source: 'n_m10', target: 'n_m12', relation: 'DEPENDS_ON' },
      { id: 'e_m9', source: 'n_m5', target: 'n_m13', relation: 'INFLUENCES' },
      { id: 'e_m10', source: 'n_m13', target: 'n_m10', relation: 'CONFLICTS_WITH' },
      { id: 'e_m11', source: 'n_m14', target: 'n_m12', relation: 'CONFLICTS_WITH' },
      { id: 'e_m12', source: 'n_m15', target: 'n_m11', relation: 'CONFLICTS_WITH' },
      { id: 'e_m13', source: 'n_m1', target: 'n_m3', relation: 'ALIGNS_WITH' },
      { id: 'e_m14', source: 'n_m3', target: 'n_m4', relation: 'ALIGNS_WITH' },
      { id: 'e_m15', source: 'n_m2', target: 'n_m6', relation: 'INFLUENCES' },
      { id: 'e_m16', source: 'n_m1', target: 'n_m17', relation: 'INFLUENCES' }
    ]
  },

  'crisis-response': {
    operationName: 'Crisis Response Protocol',
    nodes: [
      { id: 'n_c1', type: 'STAKEHOLDER', label: 'Crisis Manager', influence: 10, interest: 10, position: 'ally' },
      { id: 'n_c2', type: 'STAKEHOLDER', label: 'Legal Team Lead', influence: 8, interest: 9, position: 'ally' },
      { id: 'n_c3', type: 'STAKEHOLDER', label: 'Comms Director', influence: 7, interest: 9, position: 'ally' },
      { id: 'n_c4', type: 'STAKEHOLDER', label: 'Board Chair', influence: 9, interest: 8, position: 'ally' },
      { id: 'n_c5', type: 'STAKEHOLDER', label: 'Media (Press)', influence: 8, interest: 7, position: 'neutral' },
      { id: 'n_c6', type: 'RESOURCE', label: 'Emergency Fund', resourceType: 'financial', availability: 8 },
      { id: 'n_c7', type: 'RESOURCE', label: 'Legal Retainer', resourceType: 'financial', availability: 7 },
      { id: 'n_c8', type: 'RESOURCE', label: 'Crisis Comms Team', resourceType: 'human', availability: 6 },
      { id: 'n_c9', type: 'OBJECTIVE', label: 'Stakeholder Confidence', priority: 'critical', timeframe: '48 hours' },
      { id: 'n_c10', type: 'OBJECTIVE', label: 'Narrative Control', priority: 'critical', timeframe: '24 hours' },
      { id: 'n_c11', type: 'OBJECTIVE', label: 'Legal Position Secured', priority: 'high', timeframe: '72 hours' },
      { id: 'n_c12', type: 'RISK', label: 'Media Leak Escalation', probability: 7, impact: 8, riskCategory: 'operational' },
      { id: 'n_c13', type: 'RISK', label: 'Regulatory Probe', probability: 5, impact: 9, riskCategory: 'regulatory' },
      { id: 'n_c14', type: 'RISK', label: 'Stock Price Collapse', probability: 6, impact: 10, riskCategory: 'financial' },
      { id: 'n_c15', type: 'ACTION', label: 'Issue Public Statement', effort: 5, status: 'planned' },
      { id: 'n_c16', type: 'ACTION', label: 'Legal Hold on Documents', effort: 4, status: 'planned' },
      { id: 'n_c17', type: 'ACTION', label: 'Board Notification', effort: 3, status: 'planned' }
    ],
    edges: [
      { id: 'e_c1', source: 'n_c15', target: 'n_c10', relation: 'DEPENDS_ON' },
      { id: 'e_c2', source: 'n_c16', target: 'n_c11', relation: 'DEPENDS_ON' },
      { id: 'e_c3', source: 'n_c17', target: 'n_c9', relation: 'DEPENDS_ON' },
      { id: 'e_c4', source: 'n_c8', target: 'n_c15', relation: 'REQUIRES' },
      { id: 'e_c5', source: 'n_c7', target: 'n_c16', relation: 'REQUIRES' },
      { id: 'e_c6', source: 'n_c6', target: 'n_c9', relation: 'REQUIRES' },
      { id: 'e_c7', source: 'n_c10', target: 'n_c9', relation: 'DEPENDS_ON' },
      { id: 'e_c8', source: 'n_c11', target: 'n_c9', relation: 'DEPENDS_ON' },
      { id: 'e_c9', source: 'n_c12', target: 'n_c10', relation: 'CONFLICTS_WITH' },
      { id: 'e_c10', source: 'n_c13', target: 'n_c11', relation: 'CONFLICTS_WITH' },
      { id: 'e_c11', source: 'n_c14', target: 'n_c9', relation: 'CONFLICTS_WITH' },
      { id: 'e_c12', source: 'n_c5', target: 'n_c12', relation: 'INFLUENCES' },
      { id: 'e_c13', source: 'n_c1', target: 'n_c15', relation: 'INFLUENCES' },
      { id: 'e_c14', source: 'n_c1', target: 'n_c2', relation: 'ALIGNS_WITH' },
      { id: 'e_c15', source: 'n_c1', target: 'n_c3', relation: 'ALIGNS_WITH' },
      { id: 'e_c16', source: 'n_c5', target: 'n_c10', relation: 'INFLUENCES' }
    ]
  },

  'org-change': {
    operationName: 'Organizational Transformation',
    nodes: [
      { id: 'n_o1', type: 'STAKEHOLDER', label: 'Change Leader (C-suite)', influence: 10, interest: 10, position: 'ally' },
      { id: 'n_o2', type: 'STAKEHOLDER', label: 'Union Representative', influence: 7, interest: 9, position: 'neutral' },
      { id: 'n_o3', type: 'STAKEHOLDER', label: 'Department Heads', influence: 6, interest: 7, position: 'neutral' },
      { id: 'n_o4', type: 'STAKEHOLDER', label: 'Change Champions', influence: 5, interest: 9, position: 'ally' },
      { id: 'n_o5', type: 'STAKEHOLDER', label: 'Frontline Employees', influence: 4, interest: 6, position: 'neutral' },
      { id: 'n_o6', type: 'RESOURCE', label: 'Training Budget', resourceType: 'financial', availability: 6 },
      { id: 'n_o7', type: 'RESOURCE', label: 'Change Consultants', resourceType: 'human', availability: 5 },
      { id: 'n_o8', type: 'RESOURCE', label: 'Communication Platform', resourceType: 'physical', availability: 7 },
      { id: 'n_o9', type: 'OBJECTIVE', label: 'Culture Transformation', priority: 'high', timeframe: '12 months' },
      { id: 'n_o10', type: 'OBJECTIVE', label: 'Process Redesign Complete', priority: 'high', timeframe: '6 months' },
      { id: 'n_o11', type: 'OBJECTIVE', label: 'Employee Adoption 80%', priority: 'medium', timeframe: '9 months' },
      { id: 'n_o12', type: 'RISK', label: 'Active Resistance Movement', probability: 6, impact: 7, riskCategory: 'operational' },
      { id: 'n_o13', type: 'RISK', label: 'Skill Gap Exceeds Capacity', probability: 7, impact: 6, riskCategory: 'operational' },
      { id: 'n_o14', type: 'RISK', label: 'Budget Overrun', probability: 5, impact: 7, riskCategory: 'financial' },
      { id: 'n_o15', type: 'ACTION', label: 'Leadership Alignment Workshop', effort: 6, status: 'planned' },
      { id: 'n_o16', type: 'ACTION', label: 'Communication Campaign', effort: 5, status: 'planned' },
      { id: 'n_o17', type: 'ACTION', label: 'Training Program Rollout', effort: 8, status: 'planned' }
    ],
    edges: [
      { id: 'e_o1', source: 'n_o15', target: 'n_o9', relation: 'DEPENDS_ON' },
      { id: 'e_o2', source: 'n_o16', target: 'n_o9', relation: 'DEPENDS_ON' },
      { id: 'e_o3', source: 'n_o17', target: 'n_o11', relation: 'DEPENDS_ON' },
      { id: 'e_o4', source: 'n_o10', target: 'n_o11', relation: 'DEPENDS_ON' },
      { id: 'e_o5', source: 'n_o9', target: 'n_o11', relation: 'DEPENDS_ON' },
      { id: 'e_o6', source: 'n_o6', target: 'n_o17', relation: 'REQUIRES' },
      { id: 'e_o7', source: 'n_o7', target: 'n_o15', relation: 'REQUIRES' },
      { id: 'e_o8', source: 'n_o8', target: 'n_o16', relation: 'REQUIRES' },
      { id: 'e_o9', source: 'n_o12', target: 'n_o9', relation: 'CONFLICTS_WITH' },
      { id: 'e_o10', source: 'n_o13', target: 'n_o17', relation: 'CONFLICTS_WITH' },
      { id: 'e_o11', source: 'n_o14', target: 'n_o6', relation: 'CONFLICTS_WITH' },
      { id: 'e_o12', source: 'n_o1', target: 'n_o4', relation: 'ALIGNS_WITH' },
      { id: 'e_o13', source: 'n_o2', target: 'n_o12', relation: 'INFLUENCES' },
      { id: 'e_o14', source: 'n_o1', target: 'n_o15', relation: 'INFLUENCES' },
      { id: 'e_o15', source: 'n_o3', target: 'n_o10', relation: 'DEPENDS_ON' },
      { id: 'e_o16', source: 'n_o4', target: 'n_o5', relation: 'INFLUENCES' }
    ]
  },

  'competitive-defense': {
    operationName: 'Competitive Defense Initiative',
    nodes: [
      { id: 'n_d1', type: 'STAKEHOLDER', label: 'Product Lead', influence: 8, interest: 9, position: 'ally' },
      { id: 'n_d2', type: 'STAKEHOLDER', label: 'Sales Director', influence: 7, interest: 8, position: 'ally' },
      { id: 'n_d3', type: 'STAKEHOLDER', label: 'Patent Attorney', influence: 6, interest: 8, position: 'ally' },
      { id: 'n_d4', type: 'STAKEHOLDER', label: 'Strategic Partner', influence: 7, interest: 7, position: 'ally' },
      { id: 'n_d5', type: 'STAKEHOLDER', label: 'Competitor (New Entrant)', influence: 6, interest: 9, position: 'adversary' },
      { id: 'n_d6', type: 'RESOURCE', label: 'R&D Budget', resourceType: 'financial', availability: 6 },
      { id: 'n_d7', type: 'RESOURCE', label: 'Patent Portfolio', resourceType: 'intellectual', availability: 8 },
      { id: 'n_d8', type: 'RESOURCE', label: 'Customer Database', resourceType: 'intellectual', availability: 7 },
      { id: 'n_d9', type: 'OBJECTIVE', label: 'Maintain Market Position', priority: 'critical', timeframe: '6 months' },
      { id: 'n_d10', type: 'OBJECTIVE', label: 'Feature Parity Achieved', priority: 'high', timeframe: 'Q3 2025' },
      { id: 'n_d11', type: 'OBJECTIVE', label: 'Customer Retention 95%', priority: 'high', timeframe: 'Q4 2025' },
      { id: 'n_d12', type: 'RISK', label: 'Patent Expiry', probability: 4, impact: 9, riskCategory: 'legal' },
      { id: 'n_d13', type: 'RISK', label: 'New Entrant Innovation', probability: 7, impact: 7, riskCategory: 'market' },
      { id: 'n_d14', type: 'RISK', label: 'Price Undercutting', probability: 8, impact: 6, riskCategory: 'market' },
      { id: 'n_d15', type: 'ACTION', label: 'Accelerate Feature Roadmap', effort: 9, status: 'planned' },
      { id: 'n_d16', type: 'ACTION', label: 'File Defensive Patents', effort: 7, status: 'planned' },
      { id: 'n_d17', type: 'ACTION', label: 'Launch Loyalty Program', effort: 5, status: 'planned' }
    ],
    edges: [
      { id: 'e_d1', source: 'n_d15', target: 'n_d10', relation: 'DEPENDS_ON' },
      { id: 'e_d2', source: 'n_d16', target: 'n_d10', relation: 'DEPENDS_ON' },
      { id: 'e_d3', source: 'n_d17', target: 'n_d11', relation: 'DEPENDS_ON' },
      { id: 'e_d4', source: 'n_d10', target: 'n_d9', relation: 'DEPENDS_ON' },
      { id: 'e_d5', source: 'n_d11', target: 'n_d9', relation: 'DEPENDS_ON' },
      { id: 'e_d6', source: 'n_d6', target: 'n_d15', relation: 'REQUIRES' },
      { id: 'e_d7', source: 'n_d7', target: 'n_d16', relation: 'REQUIRES' },
      { id: 'e_d8', source: 'n_d8', target: 'n_d17', relation: 'REQUIRES' },
      { id: 'e_d9', source: 'n_d5', target: 'n_d13', relation: 'INFLUENCES' },
      { id: 'e_d10', source: 'n_d5', target: 'n_d14', relation: 'INFLUENCES' },
      { id: 'e_d11', source: 'n_d12', target: 'n_d9', relation: 'CONFLICTS_WITH' },
      { id: 'e_d12', source: 'n_d13', target: 'n_d10', relation: 'CONFLICTS_WITH' },
      { id: 'e_d13', source: 'n_d14', target: 'n_d11', relation: 'CONFLICTS_WITH' },
      { id: 'e_d14', source: 'n_d1', target: 'n_d3', relation: 'ALIGNS_WITH' },
      { id: 'e_d15', source: 'n_d1', target: 'n_d4', relation: 'ALIGNS_WITH' },
      { id: 'e_d16', source: 'n_d2', target: 'n_d11', relation: 'INFLUENCES' }
    ]
  },

  'policy-advocacy': {
    operationName: 'Policy Advocacy Campaign',
    nodes: [
      { id: 'n_p1', type: 'STAKEHOLDER', label: 'Policy Director', influence: 8, interest: 10, position: 'ally' },
      { id: 'n_p2', type: 'STAKEHOLDER', label: 'Key Legislator', influence: 9, interest: 6, position: 'neutral' },
      { id: 'n_p3', type: 'STAKEHOLDER', label: 'Coalition Partner', influence: 6, interest: 8, position: 'ally' },
      { id: 'n_p4', type: 'STAKEHOLDER', label: 'Industry Association', influence: 7, interest: 7, position: 'ally' },
      { id: 'n_p5', type: 'STAKEHOLDER', label: 'Opposition Group', influence: 7, interest: 9, position: 'adversary' },
      { id: 'n_p6', type: 'RESOURCE', label: 'Campaign Fund', resourceType: 'financial', availability: 6 },
      { id: 'n_p7', type: 'RESOURCE', label: 'Research Report', resourceType: 'intellectual', availability: 8 },
      { id: 'n_p8', type: 'RESOURCE', label: 'Grassroots Network', resourceType: 'network', availability: 5 },
      { id: 'n_p9', type: 'OBJECTIVE', label: 'Bill Passage', priority: 'critical', timeframe: 'Legislative session' },
      { id: 'n_p10', type: 'OBJECTIVE', label: 'Coalition Building', priority: 'high', timeframe: '3 months' },
      { id: 'n_p11', type: 'OBJECTIVE', label: 'Public Support 60%+', priority: 'medium', timeframe: '6 months' },
      { id: 'n_p12', type: 'RISK', label: 'Opposition Mobilization', probability: 7, impact: 8, riskCategory: 'political' },
      { id: 'n_p13', type: 'RISK', label: 'Legislative Timeline Shift', probability: 6, impact: 7, riskCategory: 'political' },
      { id: 'n_p14', type: 'RISK', label: 'Media Backlash', probability: 5, impact: 6, riskCategory: 'political' },
      { id: 'n_p15', type: 'ACTION', label: 'Draft Legislative Language', effort: 8, status: 'planned' },
      { id: 'n_p16', type: 'ACTION', label: 'Coalition Outreach', effort: 6, status: 'planned' },
      { id: 'n_p17', type: 'ACTION', label: 'Public Awareness Campaign', effort: 7, status: 'planned' }
    ],
    edges: [
      { id: 'e_p1', source: 'n_p15', target: 'n_p9', relation: 'DEPENDS_ON' },
      { id: 'e_p2', source: 'n_p16', target: 'n_p10', relation: 'DEPENDS_ON' },
      { id: 'e_p3', source: 'n_p17', target: 'n_p11', relation: 'DEPENDS_ON' },
      { id: 'e_p4', source: 'n_p10', target: 'n_p9', relation: 'DEPENDS_ON' },
      { id: 'e_p5', source: 'n_p11', target: 'n_p9', relation: 'DEPENDS_ON' },
      { id: 'e_p6', source: 'n_p6', target: 'n_p17', relation: 'REQUIRES' },
      { id: 'e_p7', source: 'n_p7', target: 'n_p15', relation: 'REQUIRES' },
      { id: 'e_p8', source: 'n_p8', target: 'n_p16', relation: 'REQUIRES' },
      { id: 'e_p9', source: 'n_p5', target: 'n_p12', relation: 'INFLUENCES' },
      { id: 'e_p10', source: 'n_p12', target: 'n_p9', relation: 'CONFLICTS_WITH' },
      { id: 'e_p11', source: 'n_p13', target: 'n_p9', relation: 'CONFLICTS_WITH' },
      { id: 'e_p12', source: 'n_p14', target: 'n_p11', relation: 'CONFLICTS_WITH' },
      { id: 'e_p13', source: 'n_p1', target: 'n_p3', relation: 'ALIGNS_WITH' },
      { id: 'e_p14', source: 'n_p3', target: 'n_p4', relation: 'ALIGNS_WITH' },
      { id: 'e_p15', source: 'n_p2', target: 'n_p9', relation: 'INFLUENCES' },
      { id: 'e_p16', source: 'n_p1', target: 'n_p2', relation: 'INFLUENCES' }
    ]
  }
};

function loadTemplate(name) {
  const t = TEMPLATES[name];
  if (!t) { showToast('Template not found', 'error'); return; }

  state.nodes = JSON.parse(JSON.stringify(t.nodes));
  state.edges = JSON.parse(JSON.stringify(t.edges));
  state.operationName = t.operationName;
  state.selectedId = null;
  state.selectedType = null;
  state.generatedPlan = null;
  state.analytics = null;

  const opNameEl = document.getElementById('op-name');
  if (opNameEl) opNameEl.value = state.operationName;

  refreshGraph();
  populateDropdowns();
  hideEditor();

  const analysisEl = document.getElementById('analysis-output');
  if (analysisEl) analysisEl.innerHTML = defaultEmptyState();
  const analyticsEl = document.getElementById('analytics-content');
  if (analyticsEl) analyticsEl.innerHTML = '<p class="help-text">Build a graph and click Analyze to see analytics.</p>';
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.disabled = true;

  showToast(`Template "${t.operationName}" loaded`, 'success');
}

// ============================================================================
// 14. UTILITY FUNCTIONS
// ============================================================================

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = msg;
  container.appendChild(toast);

  // Animate in
  requestAnimationFrame(() => {
    toast.style.opacity = '1';
    toast.style.transform = 'translateX(0)';
  });

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
  }, 3000);
}

function defaultEmptyState() {
  return `
    <div class="empty-state">
      <h3>No Analysis Available</h3>
      <p>Build an operational graph and click <strong>Analyze Graph</strong> to generate strategic intelligence.</p>
      <p class="hint">Start with: 1+ OBJECTIVE, 2+ STAKEHOLDER, relevant RESOURCE and RISK nodes.</p>
    </div>
  `;
}

// ============================================================================
// 15. INITIALIZATION
// ============================================================================

function init() {
  initCytoscape();
  updateDynamicFields();
  populateDropdowns();

  // Try load from storage
  const raw = localStorage.getItem('cse_v2_data');
  if (raw) {
    loadState();
  } else {
    loadTemplate('market-entry');
  }

  // Event listeners
  const addNodeBtn = document.getElementById('add-node-btn');
  if (addNodeBtn) addNodeBtn.addEventListener('click', addNode);

  const addEdgeBtn = document.getElementById('add-edge-btn');
  if (addEdgeBtn) addEdgeBtn.addEventListener('click', addEdge);

  const updateBtn = document.getElementById('update-btn');
  if (updateBtn) updateBtn.addEventListener('click', updateSelected);

  const deleteBtn = document.getElementById('delete-btn');
  if (deleteBtn) deleteBtn.addEventListener('click', deleteSelected);

  const saveBtn = document.getElementById('save-btn');
  if (saveBtn) saveBtn.addEventListener('click', saveState);

  const loadBtn = document.getElementById('load-btn');
  if (loadBtn) loadBtn.addEventListener('click', loadState);

  const clearBtn = document.getElementById('clear-btn');
  if (clearBtn) clearBtn.addEventListener('click', clearState);

  const importBtn = document.getElementById('import-btn');
  const importFile = document.getElementById('import-file');
  if (importBtn && importFile) {
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', e => {
      if (e.target.files && e.target.files[0]) importJSON(e.target.files[0]);
    });
  }

  const exportJsonBtn = document.getElementById('export-json-btn');
  if (exportJsonBtn) exportJsonBtn.addEventListener('click', exportJSON);

  const analyzeBtn = document.getElementById('analyze-btn');
  if (analyzeBtn) analyzeBtn.addEventListener('click', runFullAnalysis);

  const exportPdfBtn = document.getElementById('export-btn');
  if (exportPdfBtn) exportPdfBtn.addEventListener('click', exportToPDF);

  const nodeTypeEl = document.getElementById('node-type');
  if (nodeTypeEl) nodeTypeEl.addEventListener('change', updateDynamicFields);

  const nodeLabelEl = document.getElementById('node-label');
  if (nodeLabelEl) {
    nodeLabelEl.addEventListener('keypress', e => {
      if (e.key === 'Enter') addNode();
    });
  }

  const opNameEl = document.getElementById('op-name');
  if (opNameEl) {
    opNameEl.addEventListener('change', e => {
      state.operationName = e.target.value || 'Unnamed Operation';
    });
  }

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => { p.style.display = 'none'; });
      btn.classList.add('active');
      const panel = document.getElementById(`tab-${btn.dataset.tab}`);
      if (panel) panel.style.display = 'block';
    });
  });

  // Template buttons
  document.querySelectorAll('.template-btn').forEach(btn => {
    btn.addEventListener('click', () => loadTemplate(btn.dataset.template));
  });

  // Graph controls
  const zoomIn = document.getElementById('zoom-in');
  if (zoomIn) zoomIn.addEventListener('click', () => { if (state.cy) state.cy.zoom(state.cy.zoom() * 1.2); });

  const zoomOut = document.getElementById('zoom-out');
  if (zoomOut) zoomOut.addEventListener('click', () => { if (state.cy) state.cy.zoom(state.cy.zoom() * 0.8); });

  const fitGraph = document.getElementById('fit-graph');
  if (fitGraph) fitGraph.addEventListener('click', () => { if (state.cy) state.cy.fit(30); });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (state.selectedId && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
        deleteSelected();
      }
    }
  });

  // Set initial export button state
  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.disabled = true;
}

document.addEventListener('DOMContentLoaded', init);

// ============================================================================
// 16. MODULE EXPORTS (for testing / bundling)
// ============================================================================

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    state,
    computeDegreeCentrality,
    computeBetweennessCentrality,
    computeClosenessCentrality,
    computeEigenvectorCentrality,
    computeAllCentralities,
    traceDependencyChain,
    detectCoalitions,
    analyzeVulnerabilities,
    analyzeResourceGaps,
    computeFeasibility,
    identifyBottlenecks,
    computeCriticalPaths,
    generateCOAs,
    buildExecutiveSummary,
    buildKeyFindings,
    escapeHtml,
    TEMPLATES
  };
}


// ============================================================================
// 17. TUTORIAL ENGINE
// ============================================================================

const TOUR_STEPS = [
  {
    target: '.panel-left',
    title: 'Model Configuration Panel',
    content: 'This is where you build your operational model. Create nodes (stakeholders, objectives, resources, risks, actions) and define relationships between them. Switch between <strong>Elements</strong>, <strong>Analytics</strong>, <strong>Templates</strong>, and <strong>Learn</strong> tabs.',
    position: 'right'
  },
  {
    target: '#node-type',
    title: 'Node Types',
    content: 'Choose from five node types: <strong style="color:var(--color-stakeholder)">STAKEHOLDER</strong> (people/orgs with agency), <strong style="color:var(--color-objective)">OBJECTIVE</strong> (desired outcomes), <strong style="color:var(--color-resource)">RESOURCE</strong> (assets), <strong style="color:var(--color-risk)">RISK</strong> (threats), and <strong style="color:var(--color-action)">ACTION</strong> (planned initiatives). Each type has specific attributes.',
    position: 'right'
  },
  {
    target: '#add-node-btn',
    title: 'Adding Nodes',
    content: 'Fill in the node details and click <strong>Add Node</strong>. The node will appear on the graph canvas. You can select any node to edit or delete it.',
    position: 'right'
  },
  {
    target: '#edge-source',
    title: 'Relationships',
    content: 'Connect nodes with relationships: <strong>INFLUENCES</strong> (power), <strong>DEPENDS_ON</strong> (prerequisite), <strong>ALIGNS_WITH</strong> (cooperation), <strong>CONFLICTS_WITH</strong> (opposition), <strong>REQUIRES</strong> (resource need). Relationships drive the strategic analysis.',
    position: 'right'
  },
  {
    target: '#cy',
    title: 'Operational Graph',
    content: 'The graph visualizes your entire operational model. Node size reflects importance. Colors indicate type. Click to select, drag to pan, scroll to zoom. Use the controls in the bottom-right to zoom and fit.',
    position: 'left'
  },
  {
    target: '#analyze-btn',
    title: 'Analyze Graph',
    content: 'Click this button to run the full strategic analysis. The engine executes 10 graph algorithms: centrality analysis, dependency chain tracing, coalition detection, vulnerability analysis, resource gap analysis, and feasibility scoring.',
    position: 'bottom'
  },
  {
    target: '.panel-right',
    title: 'Strategic Synthesis Output',
    content: 'After analysis, this panel displays: <strong>Situation Assessment</strong> (network stats, power map), <strong>Strategic Analysis</strong> (dependencies, bottlenecks), <strong>Courses of Action</strong> (phased execution plans), <strong>Risk Register</strong>, and <strong>Execution Dashboard</strong>.',
    position: 'left'
  },
  {
    target: '#export-btn',
    title: 'Export Dossier',
    content: 'Generate a professional multi-page PDF intelligence dossier with cover page, executive summary, situation assessment, strategic analysis, courses of action, risk register, and stakeholder map.',
    position: 'bottom'
  }
];

let tourActive = false;
let tourCurrentStep = 0;

// ============================================================================
// 17.1 TOUR ENGINE
// ============================================================================

function startTour() {
  tourActive = true;
  tourCurrentStep = 0;
  const overlay = document.getElementById('tour-overlay');
  if (overlay) {
    overlay.style.display = 'block';
    overlay.classList.add('active');
  }
  renderTourStep();
}

function endTour() {
  tourActive = false;
  const overlay = document.getElementById('tour-overlay');
  if (overlay) {
    overlay.style.display = 'none';
    overlay.classList.remove('active');
  }
  // Hide spotlight
  const spotlight = document.getElementById('tour-spotlight');
  if (spotlight) {
    spotlight.style.width = '0';
    spotlight.style.height = '0';
    spotlight.style.opacity = '0';
  }
}

function renderTourStep() {
  if (!tourActive || tourCurrentStep < 0 || tourCurrentStep >= TOUR_STEPS.length) return;

  const step = TOUR_STEPS[tourCurrentStep];
  const targetEl = document.querySelector(step.target);
  const spotlight = document.getElementById('tour-spotlight');
  const tooltip = document.getElementById('tour-tooltip');
  const stepNum = document.getElementById('tour-step-num');
  const stepTotal = document.getElementById('tour-step-total');
  const tooltipBody = document.getElementById('tour-tooltip-body');
  const prevBtn = document.getElementById('tour-prev-btn');
  const nextBtn = document.getElementById('tour-next-btn');

  // Update step counter
  if (stepNum) stepNum.textContent = tourCurrentStep + 1;
  if (stepTotal) stepTotal.textContent = TOUR_STEPS.length;

  // Update content
  if (tooltipBody) {
    tooltipBody.innerHTML = '<strong>' + step.title + '</strong><p>' + step.content + '</p>';
  }

  // Button states
  if (prevBtn) prevBtn.disabled = tourCurrentStep === 0;
  if (nextBtn) nextBtn.textContent = tourCurrentStep === TOUR_STEPS.length - 1 ? 'Finish' : 'Next';

  // Position spotlight and tooltip
  if (targetEl && spotlight && tooltip) {
    const rect = targetEl.getBoundingClientRect();
    const padding = 8;

    spotlight.style.left = (rect.left - padding) + 'px';
    spotlight.style.top = (rect.top - padding) + 'px';
    spotlight.style.width = (rect.width + padding * 2) + 'px';
    spotlight.style.height = (rect.height + padding * 2) + 'px';
    spotlight.style.opacity = '1';

    // Position tooltip based on step.position
    const tooltipWidth = 340;
    const tooltipHeight = tooltip.offsetHeight || 180;
    const gap = 16;
    let left, top;

    switch (step.position) {
      case 'right':
        left = rect.right + gap;
        top = rect.top + rect.height / 2 - tooltipHeight / 2;
        break;
      case 'left':
        left = rect.left - tooltipWidth - gap;
        top = rect.top + rect.height / 2 - tooltipHeight / 2;
        break;
      case 'bottom':
        left = rect.left + rect.width / 2 - tooltipWidth / 2;
        top = rect.bottom + gap;
        break;
      case 'top':
        left = rect.left + rect.width / 2 - tooltipWidth / 2;
        top = rect.top - tooltipHeight - gap;
        break;
      default:
        left = rect.right + gap;
        top = rect.top;
    }

    // Clamp to viewport
    left = Math.max(10, Math.min(window.innerWidth - tooltipWidth - 10, left));
    top = Math.max(10, Math.min(window.innerHeight - tooltipHeight - 10, top));

    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
  }
}

function tourNextStep() {
  if (tourCurrentStep < TOUR_STEPS.length - 1) {
    tourCurrentStep++;
    renderTourStep();
  } else {
    endTour();
  }
}

function tourPrevStep() {
  if (tourCurrentStep > 0) {
    tourCurrentStep--;
    renderTourStep();
  }
}

// ============================================================================
// 17.2 MODAL MANAGEMENT
// ============================================================================

function showWelcomeModal() {
  const modal = document.getElementById('welcome-modal');
  if (modal) modal.style.display = 'flex';
}

function hideWelcomeModal() {
  const modal = document.getElementById('welcome-modal');
  if (modal) modal.style.display = 'none';

  // Check "don't show again"
  const skipCheckbox = document.getElementById('skip-welcome');
  if (skipCheckbox && skipCheckbox.checked) {
    try {
      localStorage.setItem('cse_welcome_shown', 'true');
    } catch (e) {
      // localStorage may be unavailable
    }
  }
}

function showTutorialModal(title, contentHTML) {
  const modal = document.getElementById('tutorial-modal');
  const titleEl = document.getElementById('tutorial-modal-title');
  const bodyEl = document.getElementById('tutorial-modal-body');
  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.innerHTML = contentHTML;
  if (modal) modal.style.display = 'flex';
}

function hideTutorialModal() {
  const modal = document.getElementById('tutorial-modal');
  if (modal) modal.style.display = 'none';
}

// ============================================================================
// 17.3 TUTORIAL EVENT LISTENERS
// ============================================================================

function initTutorial() {
  try {
    // Help button opens welcome modal
    const helpBtn = document.getElementById('help-btn');
    if (helpBtn) {
      helpBtn.addEventListener('click', showWelcomeModal);
    }

    // Welcome modal buttons
    const welcomeClose = document.getElementById('welcome-close-btn');
    if (welcomeClose) welcomeClose.addEventListener('click', hideWelcomeModal);

    const welcomeDismiss = document.getElementById('welcome-dismiss-btn');
    if (welcomeDismiss) welcomeDismiss.addEventListener('click', hideWelcomeModal);

    const welcomeStart = document.getElementById('welcome-start-btn');
    if (welcomeStart) {
      welcomeStart.addEventListener('click', function() {
        hideWelcomeModal();
        setTimeout(startTour, 300);
      });
    }

    // Tutorial modal close
    const tutorialClose = document.getElementById('tutorial-close-btn');
    if (tutorialClose) tutorialClose.addEventListener('click', hideTutorialModal);

    const tutorialDone = document.getElementById('tutorial-done-btn');
    if (tutorialDone) tutorialDone.addEventListener('click', hideTutorialModal);

    // Close modals on overlay click
    const welcomeModalEl = document.getElementById('welcome-modal');
    if (welcomeModalEl) {
      welcomeModalEl.addEventListener('click', function(e) {
        if (e.target.id === 'welcome-modal') hideWelcomeModal();
      });
    }

    const tutorialModalEl = document.getElementById('tutorial-modal');
    if (tutorialModalEl) {
      tutorialModalEl.addEventListener('click', function(e) {
        if (e.target.id === 'tutorial-modal') hideTutorialModal();
      });
    }

    // Tour navigation buttons
    const tourNextBtn = document.getElementById('tour-next-btn');
    if (tourNextBtn) tourNextBtn.addEventListener('click', tourNextStep);

    const tourPrevBtn = document.getElementById('tour-prev-btn');
    if (tourPrevBtn) tourPrevBtn.addEventListener('click', tourPrevStep);

    const tourSkipBtn = document.getElementById('tour-skip-btn');
    if (tourSkipBtn) tourSkipBtn.addEventListener('click', endTour);

    // Learn tab tour starter
    const startTourBtn = document.getElementById('start-tour-btn');
    if (startTourBtn) startTourBtn.addEventListener('click', startTour);

    const welcomeModalBtn = document.getElementById('welcome-modal-btn');
    if (welcomeModalBtn) welcomeModalBtn.addEventListener('click', showWelcomeModal);

    // Close modals on Escape key
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        if (tourActive) { endTour(); return; }
        const welcomeModal = document.getElementById('welcome-modal');
        const tutorialModal = document.getElementById('tutorial-modal');
        if (welcomeModal && welcomeModal.style.display !== 'none') hideWelcomeModal();
        if (tutorialModal && tutorialModal.style.display !== 'none') hideTutorialModal();
      }
    });

    // Show welcome on first visit
    let welcomeShown = false;
    try {
      welcomeShown = localStorage.getItem('cse_welcome_shown') === 'true';
    } catch (e) {
      // localStorage may be unavailable
    }
    if (!welcomeShown) {
      setTimeout(showWelcomeModal, 800);
    }
  } catch (err) {
    // Silently fail if tutorial DOM elements are not present
    if (typeof console !== 'undefined' && console.warn) {
      console.warn('Tutorial engine initialization skipped:', err.message);
    }
  }
}

// ============================================================================
// 17.4 WINDOW RESIZE HANDLER FOR TOUR
// ============================================================================

window.addEventListener('resize', function() {
  if (tourActive) renderTourStep();
});

// ============================================================================
// 17.5 TUTORIAL INITIALIZATION
// ============================================================================

initTutorial();
