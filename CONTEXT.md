# OnegaShop Development Roadmap

## Project Implementation Phases

### Phase 1: Database & Data Pipeline
- Update PostgreSQL schema:
  - `ID`: 5-digit number (PK/Unique).
  - `Name`: String (NOT NULL).
  - `Quantity`: Number (>=0).
  - `Category`, `Subcategory1`: Strings (NOT NULL).
  - `Subcategory2`, `Brand`, `Description`: Strings (Optional).
  - `New`: Boolean.
  - `Price`: Integer (NOT NULL, AMD).
  - `Image`: URL/Path (String, optional) or Emoji (String).
- Admin Import Engine:
  - Create `POST /api/admin/import-products` for .xlsx/.csv files.
  - Parse, validate (ID uniqueness check, field requirements), and bulk-upsert data to the DB.
  - Handle ID generation if missing (5-digit unique).

### Phase 2: Navigation Hierarchy (MegaMenu)
- Create hierarchical structure for Categories -> Subcategories -> Sub-subcategories.
- Implement React MegaMenu component with hover-based sub-sub-menu display.

### Phase 3: UI Integration
- Wire the new navigation to the shop frontend.
- Admin Panel Update: Add product management with drag-and-drop image upload or emoji picker.
- Ensure responsive behavior.
