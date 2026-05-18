# Cognitive Synthesis Engine v2.0

A professional-grade, browser-based strategic operations planning tool. Model complex situations, analyze stakeholder networks with 10 graph algorithms, and generate actionable courses of action with professional PDF dossier export.

**100% client-side.** No server. No data leaves your browser. All processing happens locally.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Quick Start](#quick-start)
- [Interface Guide](#interface-guide)
- [Node Types](#node-types)
- [Relationship Types](#relationship-types)
- [Workflow](#workflow)
- [Graph Analytics](#graph-analytics)
- [Templates](#templates)
- [Data Persistence](#data-persistence)
- [PDF Export](#pdf-export)
- [Tutorial System](#tutorial-system)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Architecture](#architecture)
- [Browser Requirements](#browser-requirements)

---

## Overview

The Cognitive Synthesis Engine (CSE) is designed for strategic planners, operations analysts, management consultants, policy advisors, and organizational leaders who need to map complex stakeholder environments, identify critical dependencies, assess feasibility, and generate structured execution plans.

It combines graph theory, network analysis, and strategic planning frameworks into a single integrated instrument. You build an operational model as a graph — stakeholders, objectives, resources, risks, and actions connected by relationships — then run automated analysis to produce intelligence-grade strategic output.

### Use Cases

| Domain | Application |
|--------|-------------|
| **Market Entry** | Map regulatory bodies, competitors, local partners, resources, and entry barriers |
| **M&A Integration** | Model deal stakeholders, integration teams, cultural risks, and closure objectives |
| **Crisis Response** | Identify key decision-makers, communication paths, risk cascades, and response priorities |
| **Organizational Change** | Map resistance points, change champions, training needs, and transformation milestones |
| **Competitive Defense** | Analyze patent positions, feature parity, strategic partners, and market vulnerabilities |
| **Policy Advocacy** | Track legislators, coalition partners, opposition, funding, and bill progression |

---

## Key Features

- **5 Node Types** — Stakeholder, Objective, Resource, Risk, Action — each with domain-specific attributes
- **5 Relationship Types** — Influences, Depends On, Aligns With, Conflicts With, Requires
- **10 Real Graph Algorithms** — Betweenness centrality (Brandes'), eigenvector centrality, dependency tracing, coalition detection, vulnerability analysis, feasibility scoring, and more
- **Automated COA Generation** — Courses of Action with phased execution plans, prerequisites, risk mitigations, and decision points
- **6 Pre-Built Templates** — Load and customize operational scenarios in one click
- **Professional PDF Export** — Multi-page intelligence dossier with cover, executive summary, risk register, and stakeholder map
- **100% Local-First** — All data in localStorage, PDF generated client-side, zero external data transmission
- **Interactive Tutorial System** — Welcome modal, 8-step guided tour, Learn tab reference, and contextual help

---

## Quick Start

### Option A: Open Directly
Open `index.html` in any modern web browser. No server required. No build step.

### Option B: Load a Template
1. Click the **Templates** tab in the left panel
2. Select a scenario (e.g., "Market Entry Strategy")
3. Customize nodes and relationships for your situation
4. Click **Analyze Graph**
5. Review the analysis in the right panel
6. Click **Export PDF Dossier** to save the report

### Option C: Build From Scratch
1. Set your operation name in the top bar
2. Add nodes: start with 1+ Objective, 2+ Stakeholder, relevant Resources and Risks
3. Connect them with relationships (e.g., Resource → Requires → Objective)
4. Click **Analyze Graph**
5. Review and export

---

## Interface Guide

```
+--------------------------------------------------------------+
| CSE  COGNITIVE SYNTHESIS ENGINE   Operation: [________] [Analyze] [Export] [Help] |
+--------------------------------------------------------------+
|                              |                               |              |
|  [Elements|Analytics|Learn] |                               |  A. Situation|
|                             |                               |     Assessment|
|  Add Node                   |                               |              |
|  Type: [STAKEHOLDER   v]    |                               |  B. Strategic|
|  Label: [____________]      |        OPERATIONAL            |     Analysis |
|  Influence: [====5====]     |           GRAPH               |              |
|  Interest:  [====5====]     |                               |  C. Courses  |
|  Position: [Unknown   v]    |                               |     of Action|
|  [Add Node]                 |                               |              |
|                             |                               |  D. Risk     |
|  Add Relationship           |                               |     Register |
|  Source: [CTO        v]     |                               |              |
|  Relation: [INFLUENCES v]   |                               |  E. Execution|
|  Target: [CEO        v]     |                               |     Dashboard|
|  [Add Relationship]         |                               |              |
|                             |                               |              |
|  Data: [Save] [Load] [Clear]|                               |              |
|                             |                               |              |
+-----------------------------+-------------------------------+--------------+
```

### Top Bar
- **Brand / Operation Name** — Identify your planning session
- **Analyze Graph** — Run the full analytical pipeline
- **Export PDF Dossier** — Generate the intelligence report (enabled after analysis)
- **Help** — Open the welcome guide

### Left Panel (300px)

| Tab | Content |
|-----|---------|
| **Elements** | Add/edit nodes and relationships. Selected element editor. Save/load/clear controls. |
| **Analytics** | Auto-populated after analysis: centrality rankings, critical paths, resource gaps. |
| **Templates** | 6 pre-built operational scenarios ready to load and customize. |
| **Learn** | Reference guide: node types, relationship types, workflow, keyboard shortcuts, tour starter. |

### Center Panel
- **Cytoscape graph canvas** — Interactive force-directed graph visualization
- **Zoom controls** — + / - / Fit to screen
- **Legend** — Color-coded node type reference

### Right Panel (500px)
Analysis output organized into 5 sections (generated after clicking Analyze):

| Section | Content |
|---------|---------|
| **A. Situation Assessment** | Network metrics, power map (centrality rankings), objective feasibility scores, top risks |
| **B. Strategic Analysis** | Dependency chains, bottleneck identification, coalition detection, vulnerability paths, resource allocation matrix |
| **C. Courses of Action** | Full COA cards per objective with prerequisites, phased execution, risk mitigations, decision points |
| **D. Risk Register** | Complete risk inventory: probability, impact, score, mitigation, owner |
| **E. Execution Dashboard** | Action status tracking, stakeholder engagement map |

---

## Node Types

Each node type has specific attributes that drive the analytical engine.

| Type | Color | Key Attributes | Use For |
|------|-------|---------------|---------|
| **STAKEHOLDER** | Blue | Influence (1-10), Interest (1-10), Position (ally/neutral/adversary/unknown) | People, organizations, groups with agency |
| **OBJECTIVE** | Green | Priority (critical/high/medium/low), Timeframe | Desired outcomes to achieve |
| **RESOURCE** | Gold | Type (financial/human/intellectual/physical/network), Availability (1-10) | Assets, capital, capabilities |
| **RISK** | Red | Probability (1-10), Impact (1-10), Category (political/market/operational/financial/legal/regulatory) | Threats, vulnerabilities, blockers |
| **ACTION** | Purple | Effort (1-10), Status (planned/active/completed) | Planned initiatives or steps |

---

## Relationship Types

Relationships define how nodes interact. The analytical engine uses them to compute centrality, trace dependencies, detect coalitions, and identify vulnerabilities.

| Type | Visual | Meaning |
|------|--------|---------|
| **INFLUENCES** | Gold arrow | Directional power or persuasion |
| **DEPENDS_ON** | Orange dashed | Hard prerequisite — target cannot proceed without source |
| **ALIGNS_WITH** | Green arrow | Cooperation or positive alignment |
| **CONFLICTS_WITH** | Red arrow | Opposition, friction, or competition |
| **REQUIRES** | Purple arrow | Resource consumption — source needs target resource |

---

## Workflow

### Step 1: Build the Graph
Add nodes representing stakeholders, objectives, resources, risks, and actions. Connect them with relationships that reflect real-world dependencies, influences, and conflicts.

**Tip:** Use the Templates tab to load a pre-built scenario as a starting point.

### Step 2: Analyze
Click **Analyze Graph**. The engine runs 10 algorithms:
- Centrality analysis (degree, betweenness, closeness, eigenvector)
- Dependency chain tracing for each objective
- Coalition detection (ALIGNS_WITH clusters)
- Bottleneck identification
- Vulnerability path analysis (RISK → OBJECTIVE)
- Resource gap analysis
- Feasibility scoring per objective

### Step 3: Review Intelligence
The right panel populates with 5 analysis sections. Each section is a collapsible card with professional formatting. Key insights:
- **Green feasibility badge** (≥ 0.65): Objective is achievable
- **Amber feasibility badge** (0.35–0.65): Requires preparatory work
- **Red feasibility badge** (< 0.35): Significant gaps — review remediation report

### Step 4: Export
Click **Export PDF Dossier** to generate a professional multi-page document including:
- Cover page (operation name, date, classification)
- Executive summary
- Situation assessment
- Strategic analysis
- Courses of action (full COA cards)
- Risk register
- Stakeholder engagement map

---

## Graph Analytics

All algorithms run client-side in real time. No data is sent to any server.

| Algorithm | Implementation | Purpose |
|-----------|---------------|---------|
| **Degree Centrality** | In/out-degree counting, normalized 0–1 | Who is most connected |
| **Betweenness Centrality** | Brandes' algorithm (BFS + dependency accumulation, O(VE)) | Who controls information flow — bottleneck detection |
| **Closeness Centrality** | Harmonic mean of shortest-path distances | Who has fastest reach to all others |
| **Eigenvector Centrality** | Power iteration to convergence (‖Ax‖ normalization) | Who is connected to important people |
| **Dependency Chain Tracing** | Recursive DFS following DEPENDS_ON/REQUIRES backward | Full prerequisite trees per objective |
| **Coalition Detection** | Connected components via DFS on ALIGNS_WITH edges | Natural alliance clusters |
| **Vulnerability Analysis** | BFS path enumeration from RISK → OBJECTIVE | How threats can disrupt objectives |
| **Resource Gap Analysis** | Transitive REQUIRES closure vs available resources | What is missing to execute |
| **Feasibility Scoring** | Weighted composite: resource×0.25 + stakeholder×0.25 + (1−risk)×0.25 + dependency×0.25 | Objective achievability score 0–1 |
| **Critical Path Analysis** | Bottleneck identification via betweenness on dependency chains | Rate-limiting nodes |

### Feasibility Score Components

Each objective receives a feasibility score (0–1) computed from four equally weighted dimensions:

1. **Resource Availability** — Required resources vs. available resources
2. **Stakeholder Support** — Weighted average of ally/neutral/adversary positions of influencing stakeholders
3. **Risk Exposure** — Maximum risk path probability × impact reaching the objective
4. **Dependency Readiness** — Resolved prerequisites vs. total prerequisites

---

## Templates

Six pre-built operational models. Load via the **Templates** tab.

| Template | Nodes | Scenario |
|----------|-------|----------|
| **Market Entry Strategy** | 10 nodes, 9 edges | Entering a new market with regulatory, competitive, and localization factors |
| **M&A Integration** | 10 nodes, 9 edges | Post-acquisition integration with deal closure, systems, and cultural alignment |
| **Crisis Response** | 10 nodes, 9 edges | Managing stakeholder confidence, narrative control, and legal positioning |
| **Organizational Change** | 10 nodes, 9 edges | Culture transformation with resistance mapping and process redesign |
| **Competitive Defense** | 10 nodes, 9 edges | Patent protection, feature parity, and strategic partnerships |
| **Policy Advocacy** | 10 nodes, 9 edges | Coalition building, legislator engagement, and bill passage |

Each template loads a complete graph. Customize nodes (labels, attributes) and relationships, then analyze.

---

## Data Persistence

### Save / Load
- **Save** — Stores the current graph (nodes, edges, operation name) to browser localStorage
- **Load** — Restores the last saved session
- **Clear** — Removes all data from memory and localStorage

### JSON Import / Export
- **Export JSON** — Downloads a `.json` file with the full graph model (portable, versioned)
- **Import JSON** — Loads a previously exported JSON file

**Data privacy:** All storage is local to your browser. No data is transmitted to any server.

---

## PDF Export

The **Export PDF Dossier** button generates a professionally formatted multi-page document using jsPDF and jspdf-autotable.

### Document Structure

| Page | Content |
|------|---------|
| Cover | Operation name, date, classification banner |
| Executive Summary | Key findings, top objectives, aggregate risk score |
| A. Situation Assessment | Network metrics, power map table, feasibility bars, risk exposure |
| B. Strategic Analysis | Dependency chains, bottleneck list, coalitions, vulnerability table, resource matrix |
| C. Courses of Action | Full COA cards per objective: phases, prerequisites, mitigations, decision points |
| D. Risk Register | Complete table: Risk, Category, Probability, Impact, Score, Mitigation, Owner |
| E. Stakeholder Map | Engagement table: Who, Role, Influence, Interest, Position |
| Centrality Appendix | Degree, betweenness, closeness, eigenvector scores for all nodes |

**Formatting:** Navy headers, alternating row shading, grid tables, page numbers, and operation-specific filenames.

---

## Tutorial System

CSE includes a comprehensive tutorial system to help new users get productive quickly.

### Welcome Modal
- Auto-shows on first visit (tracked via localStorage)
- Overview of capabilities, quick-start steps, and tour option
- "Don't show again" checkbox
- Accessible anytime via the **Help** button

### Guided Tour (8 Steps)
A step-by-step spotlight tour that highlights each major UI element:

1. Model Configuration Panel
2. Node Types
3. Adding Nodes
4. Relationships
5. Operational Graph Canvas
6. Analyze Graph Button
7. Strategic Synthesis Output
8. Export Dossier Button

**Controls:** Previous / Next / Skip. Spotlight animates smoothly between targets. Repositions on window resize.

### Learn Tab
Permanent reference panel in the left sidebar:
- Node type descriptions with color-coded indicators
- Relationship type descriptions with badge indicators
- 4-step workflow visual guide
- Keyboard shortcut reference

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| **Enter** | Add node (when label field is focused) |
| **Delete** | Delete selected element |
| **Scroll** | Zoom graph in/out |
| **Drag** | Pan graph canvas |
| **Click node** | Select and open editor |
| **Escape** | Close modal or exit active tour |

---

## Architecture

### Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Renderer** | Vanilla HTML5 / CSS3 / JavaScript (ES6+) | UI, state management, event handling |
| **Graph Engine** | Cytoscape.js 3.26.0 | Force-directed graph visualization, node/edge rendering |
| **PDF Generation** | jsPDF 2.5.1 + jspdf-autotable 3.5.31 | Multi-page dossier export |
| **Persistence** | Browser localStorage | Save/load sessions |
| **Data Portability** | JSON import/export | Share models between users |

### File Structure

```
cse/
├── index.html          # Application shell (369 lines)
│   ├── Top bar (operation name, action buttons, help)
│   ├── Left panel (Elements / Analytics / Templates / Learn tabs)
│   ├── Center panel (Cytoscape graph canvas)
│   ├── Right panel (analysis output sections)
│   └── Modal system (welcome, tutorial, guided tour overlay)
├── style.css           # Clinical white-background design system (1,437 lines)
│   ├── CSS custom properties (colors, spacing, typography)
│   ├── Layout (top bar, 3 panels, tab system)
│   ├── Components (forms, buttons, tables, cards, badges)
│   ├── Graph (Cytoscape container, controls, legend)
│   ├── Analysis output (metrics, COA cards, risk rows, progress bars)
│   └── Tutorial system (modals, tour spotlight, tooltips, workflow, shortcuts)
└── app.js              # Core engine (3,937 lines)
    ├── State management
    ├── Constants (node colors, edge colors, priority weights)
    ├── Persistence (localStorage, JSON import/export)
    ├── Cytoscape integration (initialization, styling, sync)
    ├── CRUD operations (nodes, edges, selection, editing)
    ├── Dynamic form fields (type-specific attribute editors)
    ├── Graph analytics (10 algorithms)
    ├── Strategic synthesis (feasibility, COA generation)
    ├── Rendering (5 analysis sections as HTML)
    ├── PDF export (multi-page dossier)
    ├── Templates (6 pre-built scenarios)
    ├── Tutorial engine (welcome modal, guided tour, event handling)
    └── Initialization (DOMContentLoaded, event listeners)
```

### Algorithm Complexity

| Algorithm | Time | Space |
|-----------|------|-------|
| Degree centrality | O(V + E) | O(V) |
| Betweenness centrality (Brandes') | O(VE) | O(V + E) |
| Closeness centrality | O(V(V + E)) | O(V) |
| Eigenvector centrality (power iteration) | O(k(V + E)) | O(V) |
| Dependency chain tracing | O(V + E) | O(V) |
| Coalition detection | O(V + E) | O(V) |
| Vulnerability analysis | O(R(V + E)) | O(V) |
| Resource gap analysis | O(V + E) | O(V) |
| Feasibility scoring | O(V + E) | O(1) per objective |
| Critical path analysis | O(V + E) | O(V) |

---

## Browser Requirements

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | Fully supported |
| Firefox | 88+ | Fully supported |
| Edge | 90+ | Fully supported |
| Safari | 14+ | Supported (Cytoscape WebGL fallback) |

**Minimum viewport:** 1280×720

**Required:** JavaScript enabled, localStorage available (for persistence)

**Optional:** PDF viewer for exported dossiers

---

## Data Model Reference

### Node Schema

```json
{
  "id": "n_1234567890_abc12",
  "type": "STAKEHOLDER",
  "label": "Chief Technology Officer",
  "influence": 8,
  "interest": 7,
  "position": "ally"
}
```

### Edge Schema

```json
{
  "id": "e_1234567890_def34",
  "source": "n_1234567890_abc12",
  "target": "n_1234567890_ghi56",
  "relation": "INFLUENCES"
}
```

### Export Format

```json
{
  "version": "2.0",
  "exported": "2025-01-15T10:30:00.000Z",
  "operationName": "Market Entry — APAC",
  "nodes": [...],
  "edges": [...]
}
```

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| **2.0** | Current | Professional rebuild: white UI, real graph algorithms, 5 node types, 5 edge types, 6 templates, PDF export, tutorial system |
| 1.0 | — | Initial prototype |

---

*Cognitive Synthesis Engine — Strategic planning through computational intelligence.*
