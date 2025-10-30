# Development Status Log

## 2025-10-30 - Workspace Tab UI Refactor
- Moved workspace tabs from left palette to bottom tab bar
- Show all workspaces in bottom tabs with ability to switch between them
- Only active workspace visible at a time
- Removed workspace category from left palette
- Fixed bottom bar positioning with margin from screen bottom (16px)
- Moved "Add Workspace" button to bottom bar
- Changed tabs to rounded design with full borders for better visibility
- Increased padding (py-3) and spacing (gap-2) for better tab visibility
- Reason: Better UX for workspace navigation

## Task: Create Drag-and-Drop Workflow UI with Floating Palette + Floating Workspaces

**Date:** September 23, 2025  
**Time Started:** 02:00 UTC  
**Status:** ✅ COMPLETED  

### Summary
Created a comprehensive drag-and-drop workflow UI system with floating palette and multiple workspace management.

### Components Delivered

1. **Palette Component (`components/Palette.tsx`)**
   - ✅ Floating, draggable panel on the left side
   - ✅ Contains 6 draggable items: Database, Event Queue, Call, SMS, Agent, Rule
   - ✅ Each item has proper icons from Lucide React
   - ✅ Supports drag-and-drop to workspaces
   - ✅ Palette itself is repositionable

2. **Workspace Component (`components/Workspace.tsx`)**
   - ✅ Draggable and resizable floating rectangles
   - ✅ Title bar with workspace name
   - ✅ Integrated React Flow for node management
   - ✅ Description input at bottom
   - ✅ Custom node types: Standard nodes and Rule nodes
   - ✅ Rule nodes expand into editable text areas
   - ✅ State isolation between workspaces

3. **Canvas Component (`components/Canvas.tsx`)**
   - ✅ Main area for managing multiple workspaces
   - ✅ "Add Workspace" button functionality
   - ✅ Coordinate management for all workspaces
   - ✅ Dotted grid background for visual appeal
   - ✅ Instructions overlay

4. **Workflow Page (`app/workflow/page.tsx`)**
   - ✅ Main page integrating all components
   - ✅ React Flow Provider wrapper
   - ✅ Proper component orchestration

### Technical Implementation Details

**Dependencies Installed:**
- `reactflow` - Core flow diagram functionality
- `uuid` + `@types/uuid` - Unique ID generation
- `lucide-react` - Icon library

**Key Features Implemented:**
- **Multi-workspace support:** Users can create unlimited floating workspaces
- **Drag-and-drop:** Items from palette can be dropped into any workspace
- **Node differentiation:** Rule nodes become large text areas, others are icon-based
- **Workspace isolation:** Each workspace maintains separate React Flow state
- **Responsive interactions:** Dragging, resizing, connecting nodes with edges
- **Persistent descriptions:** Each workspace has its own description field

**Custom Node Types:**
- `StandardNode`: Icon-based nodes for Database, Event Queue, Call, SMS, Agent
- `RuleNode`: Expandable text area node for rule editing

### Testing Status
- ✅ No linter errors detected
- ✅ Development server started successfully
- ✅ All components compile without issues

### Files Created/Modified
1. `components/Palette.tsx` - Floating palette component
2. `components/Workspace.tsx` - Workspace with React Flow integration  
3. `components/Canvas.tsx` - Multi-workspace manager
4. `app/workflow/page.tsx` - Main workflow page
5. `package.json` - Updated with new dependencies

### Access
Navigate to `/workflow` route to use the workflow designer.

### User Experience
- Drag palette items into workspaces to create nodes
- Move workspaces around the canvas independently  
- Resize workspaces as needed
- Connect nodes within workspaces using React Flow edges
- Rule nodes allow inline text editing
- Each workspace maintains its own state and description

**Completion Time:** 02:05 UTC (5 minutes)  
**Result:** Full implementation delivered as specified

## Update: Edge Connection Capability Added

**Date:** September 23, 2025  
**Time:** 02:07 UTC  

### Enhancement Summary
Added node connection handles to enable edge creation between nodes within workspaces.

### Changes Made
1. **Added Handle imports** from React Flow
2. **Enhanced StandardNode component** with:
   - Input handle (target) on the left side
   - Output handle (source) on the right side
   - Color-coded handles matching node type (green for database, purple for event queue, etc.)
3. **Enhanced RuleNode component** with:
   - Input and output handles for connecting rule nodes
   - Blue-colored handles matching the rule node theme
4. **Updated instructions** to guide users on connecting nodes

### Technical Details
- **Handle Positioning:** Left side for inputs (target), right side for outputs (source)
- **Visual Design:** Circular handles with type-specific colors and white borders
- **Functionality:** Full React Flow edge creation with drag-and-drop from handle to handle
- **State Management:** Edges maintained independently per workspace using `useEdgesState`

### New Capabilities
- ✅ **Create connections** between any nodes within the same workspace
- ✅ **Visual feedback** during connection creation
- ✅ **Color-coded handles** for better UX
- ✅ **Bidirectional connections** possible between all node types
- ✅ **Edge state isolation** between different workspaces

**Status:** ✅ COMPLETED - Full edge connection capability now available

## Server: Palette API Added

**Date:** September 24, 2025  
**Time:** Now  
**Status:** ✅ COMPLETED

### Summary
Added a modular Palette API to `controlopsserver` to serve palette objects to the UI and LLM/backends.

### Files
- `controlopsserver/src/app.module.ts` — single AppModule importing PaletteModule
- `controlopsserver/src/palette/palette.module.ts` — Nest module
- `controlopsserver/src/palette/palette.types.ts` — strong types
- `controlopsserver/src/palette/palette.data.ts` — concise, extensible palette items
- `controlopsserver/src/palette/palette.service.ts` — service with list and getByType
- `controlopsserver/src/palette/palette.controller.ts` — routes: `GET /api/palette`, `GET /api/palette/:type`
- `controlopsserver/src/main.ts` — CORS enabled

### Endpoints
- `GET /api/palette` → list all palette items
- `GET /api/palette/:type` → list items by type (`database|apiEndpoint|webhook|socket|pipeline|microservice|sms|rule`)

### Notes
- Kept code modular and clear; ready to extend with credentials/tenant scoping.

## Task: Add Workspace Structure to Workflow Deployment

**Date:** October 14, 2025  
**Time Started:** Current  
**Status:** ✅ COMPLETED

### Summary
Enhanced the "Deploy Rules" functionality to include complete workspace structure in workflow metadata. This allows workflows to be recreated later with the same layout, connections, and natural language rules.

### Changes Made

1. **Added `buildWorkspaceStructure()` helper function** in `Workspace.tsx`:
   - Captures workspace ID, title, and description
   - Exports all nodes with their positions, types, and data
   - Exports all edges with their connections
   - Captures workspace layout (position and size)
   - Creates a dedicated rules array with natural language text

2. **Enhanced `handleDeployWorkspace()` function**:
   - Calls `buildWorkspaceStructure()` before deployment
   - Adds workspace structure to workflow metadata under `workspace_structure` key
   - Preserves existing workflow metadata if present

### Workspace Structure Schema

The workspace structure includes:
```typescript
{
  id: string,                    // Workspace ID
  title: string,                 // Workspace title
  description: string,           // Workspace description
  nodes: [{                      // All nodes in workspace
    id: string,
    type: 'standard' | 'rule' | 'stream',
    position: { x: number, y: number },
    data: {
      label: string,
      type: string,
      originalId: string,      // Actor/Stream ID
      text?: string,           // Rule text for rule nodes
      streamId?: string,
      isConnected?: boolean,
      description?: string,
      actorType?: string,
    }
  }],
  edges: [{                      // All connections
    id: string,
    source: string,
    target: string,
    sourceHandle?: string,
    targetHandle?: string,
  }],
  layout: {                      // Workspace window layout
    position: { x: number, y: number },
    size: { width: number, height: number }
  },
  rules: [{                      // Natural language rules
    nodeId: string,
    text: string,
    position: { x: number, y: number }
  }]
}
```

### Benefits
- **Complete Recreation**: Workspace can be fully reconstructed from deployed workflow
- **Visual Layout Preserved**: Node positions and workspace dimensions stored
- **Natural Language Included**: All rule text is preserved for reference
- **Connection Map**: All node connections are documented
- **Metadata Enriched**: Workflows now contain context about their visual design

### Files Modified
- `components/Workspace.tsx` - Added workspace structure capture and metadata injection

**Completion Time:** Current  
**Result:** Workspace structure successfully added to workflow deployments

## Task: Load Workflows from API on Page Load

**Date:** October 14, 2025  
**Time Started:** Current  
**Status:** ✅ COMPLETED

### Summary
Implemented automatic loading of workflows from the backend API (`GET /api/workflows`) when the workflow page loads. Workflows with `workspace_structure` metadata are reconstructed as visual workspaces with all their nodes, edges, and layout preserved.

### Changes Made

1. **Added `fetchWorkflows()` API function** in `lib/api.ts`:
   - Fetches all workflows from `GET /api/workflows`
   - Returns typed response with workflow metadata
   - Includes `WorkflowItem` and `WorkflowsResponse` interfaces

2. **Enhanced Canvas Component** (`components/Canvas.tsx`):
   - Added `loadWorkflowsAsWorkspaces()` function to fetch and parse workflows
   - Added loading state with spinner
   - Added error handling with alert message
   - Converts workflow `metadata.workspace_structure` to workspace data
   - Filters workflows that have workspace structure
   - Falls back to creating default workspace if no workflows found

3. **Enhanced Workspace Component** (`components/Workspace.tsx`):
   - Added `initialNodes`, `initialEdges`, and `workflowId` props
   - Added initialization effect to restore nodes and edges from metadata
   - Properly restores rule node handlers and workspace context
   - Maintains backward compatibility with empty workspaces

### User Experience

When the workflow page loads:
1. **Loading indicator** appears while fetching workflows
2. **Workflows are converted** to visual workspaces automatically
3. **All nodes restored** with exact positions and connections
4. **Rule text preserved** and displayed in rule nodes
5. **Workspace layout** (position, size) exactly as saved
6. **Error handling** with user-friendly messages
7. **Fallback** creates default workspace if no workflows exist

### Features
- ✅ Automatic workflow loading on mount
- ✅ Multiple workspaces from multiple workflows
- ✅ Complete visual state restoration
- ✅ Loading and error states
- ✅ Graceful fallback to empty workspace
- ✅ Preserves workflow IDs for reference

### Files Modified
- `lib/api.ts` - Added `fetchWorkflows()` function and types
- `components/Canvas.tsx` - Added workflow loading logic
- `components/Workspace.tsx` - Added initialization from saved structure

### API Integration
- **Endpoint**: `GET http://localhost:3000/api/workflows`
- **Response Format**: `{ success: boolean, data: WorkflowItem[] }`
- **Metadata Used**: `workflow.metadata.workspace_structure`

**Completion Time:** Current  
**Result:** Workflows now automatically load and display as workspaces on page load

## Task: Show Event Structure for Pre-Existing Streams

**Date:** October 14, 2025  
**Time Started:** Current  
**Status:** ✅ COMPLETED

### Summary
Enhanced stream nodes to differentiate between generic streams (Data Stream) and pre-existing streams. Pre-existing streams now display as "Ready" and show their event structure (DTO schema) when clicked, instead of showing "Waiting for actor...".

### Changes Made

1. **Updated `lib/api.ts`**:
   - Added `fetchDTO()` function to fetch DTO schemas by ID
   - Added `DTOResponse` interface for type safety
   - Enables dynamic retrieval of event structures

2. **Enhanced StreamNode Component** in `components/Workspace.tsx`:
   - Added `isPreExisting` flag to distinguish pre-existing streams from generic streams
   - Added state for DTO schema loading and display
   - Modified `getStyles()` to show green/ready state for pre-existing streams
   - Updated click handler to fetch DTO schema on first click
   - Added "Event Structure" section in popup showing:
     - Property names and types
     - Required field indicators
     - Property descriptions
     - Loading state while fetching schema
   - Only shows "Waiting for actor..." for generic streams

3. **Updated Palette** (`components/Palette.tsx`):
   - Enhanced drag data to include stream metadata
   - Passes `streamDTO` (DTO ID) and `streamBatchSize` during drag-and-drop
   - Enables workspace to receive complete stream information

4. **Modified handleDrop** in `components/Workspace.tsx`:
   - Detects pre-existing streams (non-generic-stream items)
   - Extracts stream metadata from drag data
   - Sets `isPreExisting`, `dtoId`, and `batch_size` in node data
   - Ensures pre-existing streams are immediately usable

### User Experience

**Before:**
- All streams showed "Waiting for actor..." message
- Pre-existing streams appeared incomplete/unusable
- No way to view event structure

**After:**
- Generic "Data Stream" shows yellow with "Waiting for actor..." (unchanged)
- Pre-existing streams show green with "Ready" status
- Clicking pre-existing streams displays:
  - Stream ID
  - Description
  - Status (Ready)
  - Batch size
  - **Event Structure** with full DTO schema
    - Field names
    - Field types
    - Required field markers
    - Field descriptions

### Technical Details

**Stream States:**
1. **Generic Stream** (`generic-stream`):
   - Yellow border with pulse animation
   - "Waiting for actor..." message
   - Becomes connected when actor is attached

2. **Pre-Existing Stream** (any stream_id from backend):
   - Green border (ready state)
   - "Ready" status
   - Includes DTO ID for schema fetching
   - Immediately usable in rules

**Event Structure Display:**
- Fetched lazily on first popup open
- Shows loading spinner during fetch
- Displays properties in structured format
- Handles various schema types gracefully
- Fallback to JSON display for complex schemas

### Files Modified
- `lib/api.ts` - Added DTO fetching capability
- `components/Workspace.tsx` - Enhanced stream node logic and display
- `components/Palette.tsx` - Added stream metadata to drag data

**Completion Time:** Current  
**Result:** Pre-existing streams now correctly display as ready and show their event structure when clicked

## Task: Fix Docker Build TypeScript Error

**Date:** October 29, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Fixed TypeScript compilation error during Docker build where `AIActorGeneratorRequest` was missing required `desiredActorId` field.

### Changes Made
1. **Added `desiredActorId` field** to AI request in `CreateActorModal.tsx`:
   - Auto-generates ID using timestamp: `actor_${Date.now()}`
   - Satisfies `AIActorGeneratorRequest` type requirements

2. **Fixed schema type assertions**:
   - Cast `input_schema` and `output_schema` to proper types
   - Ensures compatibility with `CreateActorRequest` interface

### Files Modified
- `components/CreateActorModal.tsx` - Added missing field and type assertions

**Result:** Docker build now passes TypeScript validation

## Task: Update Create Data Object Modal Terminology and Placeholder

**Date:** October 29, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Updated the terminology in the Create Data Object modal to improve consistency and clarity.

### Changes Made
1. **Updated button text** from "Generate Actor" to "Generate Data Object"
2. **Updated placeholder text** from "e.g., Get all tickets from the ask table" to "e.g., Get all tickets"
3. **Updated success message** from "Actor generated and created successfully!" to "Data object generated and created successfully!"

### Files Modified
- `components/CreateActorModal.tsx` - Updated terminology and placeholder

**Result:** Create Data Object modal terminology updated for better UX

## Task: Fix Scheduled Stream Creation Logic

**Date:** October 29, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Fixed deployment logic to only create scheduled streams for data objects that emit events to streams, instead of creating schedules for all actors in workspace.

### Issue
- Deployment was creating scheduled streams for ALL actors in workspace
- Should only create schedules for data objects with output_schema connected to streams
- Caused unnecessary API calls and potential errors

### Changes Made
1. **Added output_schema filter** - Only process actors with output_schema (event producers)
2. **Added stream connection check** - Verify actor has outgoing edge to stream node
3. **Added logging** - Console logs for skipped/created schedules

### Logic
```typescript
// Only create schedules for actors that:
// 1. Have output_schema (produce events)
// 2. Are connected to stream (have outgoing edges to stream nodes)
```

### Files Modified
- `components/Workspace.tsx` - Enhanced schedule creation logic (lines 1144-1190)

**Result:** Scheduled streams now only created for data objects that emit events to streams

## Task: Categorize Palette with Dropdown Lists

**Date:** October 30, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Reorganized the left palette into categorized dropdown lists for better organization and navigation.

### Categories
1. **Data Source** - Contains actors (data objects)
2. **Queue** - Contains streams (data streams)
3. **Business Rule** - Contains rule items
4. **Actions** - Empty (ready for future items)
5. **Miscellaneous** - Empty (ready for future items)
6. **Workspace** - Empty (ready for future items)

### Changes Made
1. **Added category interface** - `PaletteCategory` with id, label, and items
2. **Added category field** to `PaletteItem` interface
3. **Added expand/collapse state** - Track which categories are expanded
4. **Added chevron icons** - ChevronDown/ChevronRight for visual feedback
5. **Reorganized UI** - Dropdown lists with item counts
6. **Preserved add buttons** - Plus buttons for Data Source and Queue categories

### Files Modified
- `components/Palette.tsx` - Complete reorganization with categorized dropdowns

**Result:** Palette now organized into collapsible categories with dropdown lists

## Task: Add Generic SQL Server Data Source with Configuration

**Date:** October 30, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Added a generic "SQL Server" item to the Data Source category that opens a configuration modal when dragged into a workspace, similar to the plus button workflow.

### Changes Made
1. **Added generic SQL Server item** to Palette with Database icon
2. **Modified handleDrop** in Workspace to detect generic-sqlserver and open modal
3. **Added CreateActorModal** to Workspace component
4. **Added modal state management** - isActorModalOpen and pendingDropPosition
5. **Categorized send* actors as actions** - senddirectmessage and sendsms now appear in Actions category
6. **Renamed generic stream** from "Data Stream" to "Queue"

### Features
- Generic SQL Server appears in Data Source category
- Drag to workspace opens actor creation modal
- User configures data object via natural language
- Modal closes after successful creation
- Actions category now has plus button for adding action data objects

### Files Modified
- `components/Palette.tsx` - Added generic SQL Server item, categorization logic
- `components/Workspace.tsx` - Added modal integration and drop handling

**Result:** Generic SQL Server data source available with drag-to-configure workflow

## Task: Update Generic SQL Server to Show Inline Configuration

**Date:** October 30, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Modified the generic SQL Server node to display "Configure me" message and open an inline configuration field above the node when clicked, instead of using a modal.

### Changes Made
1. **Created GenericSqlServerNode component** - New specialized node type
2. **Added inline configuration UI** - Text field appears above node when clicked
3. **Dashed border styling** - Visual indicator that node needs configuration
4. **"Configure me" message** - Italic text below the SQL Server icon
5. **Generate button** - Calls actor generation API directly from node
6. **Removed modal approach** - No longer opens CreateActorModal on drag

### Features
- Click node to show/hide configuration field
- Configuration field appears above the node
- Natural language prompt input
- Generate button with loading state
- Cancel button to close configuration
- Dashed border indicates unconfigured state
- Hover effect changes border to blue

### Files Modified
- `components/Workspace.tsx` - Added GenericSqlServerNode component and registered node type

**Result:** Generic SQL Server now shows inline configuration field when clicked with "Configure me" message

## Task: Connect Generic SQL Server to AI Actor Generator API

**Date:** October 30, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Updated the GenericSqlServerNode to call the correct AI Actor Generator API with proper request format including database context.

### API Integration
- **Endpoint:** `https://acetaxi-controlops-b.qryde.net/api/api/ai-actor-generator/generate`
- **Method:** POST
- **Request Format:**
```json
{
  "question": "Get all students from the student table where department is IT",
  "actorType": "db",
  "context": {
    "database": {
      "type": "sqlserver",
      "host": "192.168.85.194",
      "port": 1433,
      "database": "Qraie",
      "username": "dev",
      "password": "#9AhBw@x73Jo"
    }
  },
  "desiredActorId": "sqlserver.query_<timestamp>"
}
```

### Changes Made
1. **Imported DATABASE_CONFIG** from lib/config.ts
2. **Imported AI_ACTOR_GENERATOR_URL** from lib/config.ts
3. **Updated handleConfigSubmit** to use correct API endpoint
4. **Added proper request body format** with question, actorType, context, and desiredActorId
5. **Added error handling** with user-friendly alerts
6. **Auto-generate actor ID** using timestamp: `sqlserver.query_<timestamp>`

### Features
- Uses database configuration from config file
- Sends natural language question to AI generator
- Includes full database context (type, host, port, credentials)
- Generates unique actor IDs automatically
- Shows error messages if generation fails
- Logs success/error to console for debugging

### Files Modified
- `components/Workspace.tsx` - Updated API call in GenericSqlServerNode

**Result:** Generic SQL Server now calls AI Actor Generator API with correct format and database context

## Task: Show Completed State for Configured SQL Server

**Date:** October 30, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Updated the GenericSqlServerNode to visually indicate when the actor has been successfully generated, showing a "completed" state.

### Visual Changes

**Before Configuration:**
- Dashed gray border
- Database icon
- "Configure me" message in italic
- Gray connection handles
- Clickable to open configuration

**After Configuration:**
- Solid green border
- Checkmark icon (CheckCircle2)
- "✓ Configured" message in green
- Generated actor ID displayed below
- Green connection handles
- No longer opens configuration on click

### Changes Made
1. **Added state tracking** - `isConfigured` and `generatedActorId` states
2. **Updated visual styling** - Conditional classes based on configuration state
3. **Changed icon** - Database → CheckCircle2 when configured
4. **Added status text** - "Configure me" → "✓ Configured"
5. **Display actor ID** - Shows generated actor ID in small font
6. **Updated handles** - Gray → Green when configured
7. **Disabled reconfiguration** - Click does nothing when already configured
8. **Added handler** - `handleSqlServerConfigured` updates node data
9. **Persist state** - Configuration state stored in node data

### Features
- Visual feedback immediately after successful generation
- Green color scheme indicates success
- Actor ID visible for reference
- Configuration locked after generation
- State persists in node data
- Smooth transition animation

### Files Modified
- `components/Workspace.tsx` - Updated GenericSqlServerNode component and added state handler

**Result:** SQL Server node shows clear visual "completed" state after successful actor generation

## Task: Improve SQL Server Node UI After Configuration

**Date:** October 30, 2025  
**Time:** Current  
**Status:** ✅ COMPLETED

### Summary
Enhanced the SQL Server node UI after configuration with database icon and flashing connect edge with queue connection option.

### Changes Made
1. **Database icon retained** - Keep Database icon instead of changing to person/checkmark icon
2. **Added flashing connect edge** - Animated gradient line appears on right side when configured
3. **Added connect button** - Pulsing blue button with "+" icon
4. **Added connect menu** - Dropdown showing "Connect to Queue" option
5. **Visual feedback** - Gradient line from green to blue with pulse animation
6. **Instructional alert** - Guides user to drag from green handle to connect

### Features
- Database icon shown at all times (configured and unconfigured)
- Flashing animated edge only visible after configuration
- Pulsing connect button draws attention
- Menu with MessageSquare icon and "Connect to Queue" text
- Smooth animations and transitions
- z-index management for proper layering

### Files Modified
- `components/Workspace.tsx` - Enhanced GenericSqlServerNode with connect UI

**Result:** SQL Server node has improved UI with database icon and flashing connect edge after configuration

### Update: Enhanced Draggable Handle
- Replaced visual-only flashing edge with functional draggable handle
- Larger blue pulsing handle (5x5) when configured vs small gray handle (3x3) when unconfigured
- Glow effect with box-shadow for better visibility
- Hover effects: stops pulsing and scales up 110%
- Short gradient line connecting node to handle
- Fully draggable to connect to Queue nodes
- Removed non-functional connect menu

### Update: Details Menu with Click Button
- Removed actor ID display from configured node
- Added "View Details" clickable button below "✓ Configured" status
- Details menu shows configuration description (the prompt used to generate)
- "Save to My Custom Objects" button in menu
- Menu positioned below the button
- Closes when clicking outside
- Clean UI with green theme matching configured state
- Changed from right-click to regular click for better UX (React Flow compatibility)

### Update: Fixed Details Panel Positioning
- Changed details panel from cursor position to appearing directly above the node
- Panel now extends from the node with proper centering
- Added close button (X) to panel
- Fixed nodrag/nopan classes to prevent React Flow interference
- Panel appears with slide-in-from-bottom animation

### Update: Improved Queue Node Display
- Generic queue now shows "Queue" label in bold, larger text (text-sm font-bold)
- Shows "Waiting for input" in yellow when not connected (text-[11px] font-semibold)
- Shows "Processing Queue" in blue when creating stream (instead of stream ID)
- Shows "Ready" in green when connected (no stream ID shown for generic/dynamic streams)
- Only shows stream ID for pre-existing streams from backend (not generic or dynamically created)
- Improved text contrast and readability with darker colors (text-yellow-700, text-blue-700, text-green-700)
- Removed generic-stream ID and dynamically created stream IDs from display