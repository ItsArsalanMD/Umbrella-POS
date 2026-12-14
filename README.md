# Umbrella-POS System

Developed by **Umbrella Intelligence Private Limited**

## Ownership
This project is fully owned and maintained by **Umbrella Intelligence Private Limited**.

---

# Umbrella-POS - QA Testing & Walkthrough Guide

> [!NOTE]
> This guide is designed for the Quality Assurance (QA) and Software Testing Team. It provides a complete end-to-end walkthrough of **Umbrella-POS**, explaining how the application functions, the exact sequence for data entries, and how to set up and test physical **Barcode Scanner Machines**.

---

## 1. Executive Summary & Application Overview

**Umbrella-POS** is an enterprise Point of Sale (POS), Inventory Control, and Invoice Management Solution. It consists of two primary components:

* **Frontend (UI)**: React (TypeScript) + Vite + Material-UI (MUI) rendering a responsive web portal for Cashiers, Inventory Managers, and Administrators.
* **Backend (API)**: ASP.NET Core Web API + Entity Framework Core + SQL Server managing database transactions, authentication, barcode generation, and financial reports.

### Key Roles & Permissions

| Role | Permissions & Access Scope |
| :--- | :--- |
| **SuperAdmin** | Full system control: User & Role management, Terminal setup, Expenses, Stock, Purchases, Sales, Reports. |
| **Admin** | Full access to inventory, purchases, sales, customers, suppliers, and reports. |
| **User / Cashier / Manager** | Operational access: Opening Cashier Shifts, POS Sales Orders, Customer lookup, Stock viewing, Returns. |

---

## 2. End-to-End System Workflow (Lifecycle)

To test the application properly, tests must be conducted in the **logical business sequence**. Adding a sales order before creating products or stock will cause validation errors.

```mermaid
flowchart TD
    A["1. User Login & Shift Start<br/>(Auth & Cashier Shifts)"] --> B["2. Master Setup<br/>(Categories, Suppliers, Customers)"]
    B --> C["3. Stock & Inventory Creation<br/>(Stock List / Min Stock Alert)"]
    C --> D["4. Procurement / Purchase Entry<br/>(Creates Stock & Increments Qty)"]
    D --> E["5. Barcode Label Generation<br/>(Create & Print Barcode Labels)"]
    E --> F["6. POS Sales Order Execution<br/>(Create Order with Barcode Scanner)"]
    F --> G["7. Invoice Print & Thermal Receipt<br/>(Tax, Discounts, Payments)"]
    G --> H["8. Sales Returns & Credit Notes<br/>(Restock Inventory)"]
    H --> I["9. Cashier Shift Close & Reports<br/>(Drawer Reconciliation & Sales Reports)"]
```

---

## 3. Step-by-Step Data Entry & Operation Guide

### Phase 1: Authentication & Cashier Shift Initialization
1. **Login**: Navigate to `/login`, enter valid credentials (`SuperAdmin` / `Admin` / `User`).
2. **Open Cashier Shift**:
   * Go to **Settings > Cashier Shifts & Drawer Audit** (`/dashboard/settings/cashier-shifts`).
   * Select your **Terminal Location** (e.g., *Main Counter - POS 01*).
   * Input **Opening Cash Float** (e.g., `1000.00`).
   * Click **Open Shift**.

---

### Phase 2: Master Data Setup
Before entering inventory, set up basic reference entities:

1. **Category Management** (`/dashboard/stocks/category`):
   * Click **Add Category**.
   * Enter *Category Name* (e.g., *Electronics*, *Groceries*, *Apparel*) and *Description*.
2. **Supplier Registration** (`/suppliers/add`):
   * Enter *Company Name*, *Contact Person*, *Phone*, *Email*, *GSTIN/Tax ID*, and *Address*.
3. **Customer Management** (`/dashboard/customer/add`):
   * Enter *Customer Name*, *Phone*, *Email*, *Billing Address*, and *Shipping Address*.

---

### Phase 3: Stock Master & Inventory Management

1. **Stock List** (`/dashboard/products`):
   * Click **Add Stock Item**.
   * Enter:
     * **Product ID / Code** (e.g., `PROD-1001` or `8901234567890`).
     * **Barcode Number** (e.g., `8901234567890`).
     * **Product Name**, **Category**, **Supplier**.
     * **Cost Price** & **Retail Price**.
     * **Tax Rate %** (e.g., `18%`) & **Default Discount %**.
     * **Min Stock Alert Level** (e.g., `5` units).
2. **Item Alert & Low Stock Tracking** (`/dashboard/stocks/item-alert`):
   * Displays items where current quantity is below the *Min Stock Alert Level*.
   * Verify that low-stock items highlight in red/warning badges.

---

### Phase 4: Purchase Intake & Procurement (Stock Refill)

> [!IMPORTANT]
> Creating a **Purchase Record** automatically increases the stock quantity of the selected products in the inventory database.

1. Navigate to **Purchase > Create Purchase** (`/purchase/create`).
2. Select **Supplier** and **Purchase Date**.
3. In **Product Selection**:
   * Type or select the **Product ID** (e.g., `PROD-1001`). The system auto-fetches product details and cost price.
   * Enter **Quantity Purchased** (e.g., `50`).
   * Enter **Purchase Price per unit** and **Tax Rate %**.
   * Click **Add Item to Cart**.
4. Set **Payment Details** (*Payment Type*, *Paid Amount*, *Payment Status*).
5. Click **Submit Purchase**.
6. **QA Verification**: Check **Stock List** (`/dashboard/products`) to confirm product stock quantity increased by `50`.

---

### Phase 5: Barcode Label Generation & Printing

1. Navigate to **Stocks > Create Item Label** (`/dashboard/stocks/create-label`).
2. Select **Product Code** (e.g., `PROD-1001`).
3. Set **Barcode Type** (e.g., `CODE128`, `EAN13`, `QR`).
4. Select **Value Source**:
   * *Barcode*: Uses the assigned barcode string.
   * *Product ID*: Uses the product's internal code.
   * *Manual Input*: Allows typing a custom barcode string.
5. Adjust visual properties: *Bar Height* (default `50`), *Price*, *Currency* (`INR`/`USD`), *Company Name*, *Show Border*, *Show CheckSum*.
6. Click **Generate Barcode (Backend API)**:
   * Calls ASP.NET Core API endpoint `GET /api/Barcode/generate`.
   * Renders real PNG barcode image in the live preview container.
7. Click **Download** to save PNG barcode or **Print** to print label sheets.

---

### Phase 6: Point of Sale (POS) Sales Order Execution

1. Navigate to **Order > Create Order** (`/orders/create`).
2. Select **Customer** (auto-fills shipping address).
3. **Product Entry (Using Barcode Scanner or Manual Input)**:
   * Click into **Search Product (ID or Name)** input box.
   * Scan product barcode using handheld hardware scanner (OR manually type Product ID `PROD-1001`).
   * Verify Product Name, Retail Price, Tax %, and Discount auto-populate.
   * Enter **Quantity** and click **Add Product to Order**.
4. **Order Financial Configuration**:
   * Toggle **Apply IGST** for inter-state tax calculation (`IGST`) vs intra-state (`CGST + SGST`).
   * Set **Shipping Fee**, **Payment Method** (*Cash*, *Card*, *UPI*, *Bank Transfer*).
   * Set **Payment Status** (*Paid*, *Partial*, *Pending*).
5. Click **Submit Order**.
6. **Invoice & Thermal Printing**:
   * Automatic pop-up triggers `InvoicePrintDialog`.
   * Supports standard A4 invoice format and thermal receipt printing format.
7. **QA Verification**: Confirm stock quantity for `PROD-1001` automatically decreased by sold quantity.

---

### Phase 7: Sales Returns & Credit Notes

1. Navigate to **Order > Sales Returns & Credit Notes** (`/dashboard/order/returns`).
2. Click **Process New Return**.
3. Search by **Order Number** or **Invoice ID**.
4. Select return items and quantity returned.
5. Choose **Return Reason** (*Defective*, *Wrong Item*, *Customer Exchange*).
6. Option to **Restock Inventory** (ticking this auto-increments stock quantity).
7. Issue **Credit Note** or Cash Refund.

---

### Phase 8: Cashier Shift Closure & Reports

1. Navigate to **Settings > Cashier Shifts & Drawer Audit** (`/dashboard/settings/cashier-shifts`).
2. View total calculated sales, cash sales, card sales, and UPI sales for current shift.
3. Input **Actual Closing Cash Count**.
4. Click **Close Shift**. System calculates **Cash Variance / Discrepancy** (`Actual Cash - Expected Cash`).
5. **Reports Verification**:
   * **Sales Report** (`/dashboard/reports/sales`): Verify daily/monthly sales volume.
   * **GST / Tax Report** (`/dashboard/reports/tax`): Verify CGST/SGST vs IGST totals.
   * **Top Selling Products** (`/dashboard/reports/top-sales`): Verify volume breakdown.

---

## 4. Hardware Barcode Scanner Machine Guide

### How Physical Barcode Scanners Work

Physical barcode scanners (USB wired, 2.4GHz Wireless dongle, or Bluetooth handheld scanner guns) operate in **HID (Human Interface Device) Keyboard Emulation Mode**.

```
[Physical Product Barcode Label] 
          │ (Laser/CCD Scan)
          ▼
[Barcode Scanner Gun] 
          │ (Translates barcode lines into text characters)
          ▼
[USB / Bluetooth Receiver] 
          │ (Emulates Keyboard typing at ultra-high speed + presses Enter)
          ▼
[Active Input Field in Web Browser (InvoiceManager UI)]
```

When a user pulls the scanner trigger:
1. The scanner instantly "types" the barcode characters into whichever text input box currently has cursor focus.
2. The scanner appends a **Carriage Return / Enter Key (`\n` or `\r`)** at the end of the text string.

---

### Hardware Scanner Setup & Testing Checklist

#### Step 1: Physical Connection & Driver Verification
* Plug the scanner USB cable or 2.4GHz USB wireless dongle into the testing PC.
* Windows will install generic USB HID Keyboard drivers automatically (Plug & Play - no special drivers needed).

#### Step 2: Notepad Carriage Return Test
1. Open **Notepad** (or any text editor).
2. Point the scanner gun at any standard commercial product barcode (e.g., a bottle of water, book, or printed label).
3. Pull the trigger.
4. **Expected Result**: 
   * The exact barcode digits appear in Notepad instantly (e.g., `8901234567890`).
   * The text cursor automatically moves to the **next line** (confirming `Enter` suffix is enabled).
   * *If no Enter key occurs*: Scan the "Add CR/LF Suffix" barcode from your barcode scanner device user manual.

#### Step 3: Testing Barcode Scanning in InvoiceManager UI

##### Test Scenario A: POS Quick Sale (`/orders/create`)
1. Open **Create Order** page in Chrome/Edge/Firefox.
2. Click inside **Search Product (ID or Name)** input field.
3. Scan a product barcode label generated from the system or mapped to a product.
4. **Expected Result**:
   * The input field receives the scanned barcode text instantly.
   * The dropdown filters matching product.
   * Selecting the product auto-fills Price, Tax, and Discount.

##### Test Scenario B: Barcode Verification in Label Generator (`/dashboard/stocks/create-label`)
1. Open **Create Item Label** page.
2. Click inside **Scan Result** input box.
3. Scan a printed barcode label.
4. Click **Scan** button (or trigger hardware scan).
5. **Expected Result**: The scan result box displays the exact scanned string matching the product code or barcode value.

---

### Supported Barcode Formats & Symbologies

| Symbology | Format Type | Best Use Case | Max Character Length |
| :--- | :--- | :--- | :--- |
| **CODE128** *(Default)* | 1D Alphanumeric | General Inventory, Internal Stock SKUs, Retail | High density, supports letters & numbers |
| **CODE39** | 1D Alphanumeric | Logistics, Warehousing, Industrial | Medium density, uppercase letters & numbers |
| **EAN13** | 1D Numeric Only | Retail Products (Global standard GTIN/UPC) | Exactly 13 numeric digits |
| **EAN8** | 1D Numeric Only | Small Package Retail Products | Exactly 8 numeric digits |
| **UPC** | 1D Numeric Only | North American Retail | Exactly 12 numeric digits |
| **QR Code** | 2D Matrix | Complex URL, Serial Numbers, Multi-line Data | High capacity |

---

### Troubleshooting Scanner Issues in Testing

> [!WARNING]
> **Common Scanner Issues & Quick Solutions**:
>
> 1. **Scanner Types Numbers Very Slowly / Missing Characters**:
>    * *Cause*: Scanner USB transmission speed mismatch with browser input event handler.
>    * *Fix*: Scan "USB High-Speed HID" barcode in scanner manual.
> 2. **Scanned Barcode Does Not Trigger Product Search**:
>    * *Cause*: Cursor was not placed inside the "Search Product" text input box before scanning.
>    * *Fix*: Ensure the text field has blue focus ring before pulling the trigger.
> 3. **Barcode Scanning Adds Unwanted Characters (e.g., `^M` or extra spaces)**:
>    * *Cause*: Scanner language layout setting mismatch (e.g. US Keyboard vs UK/DE Keyboard layout).
>    * *Fix*: Set scanner keyboard language mode to US English in scanner manual.
> 4. **EAN13 Barcode Fails to Generate in Backend**:
>    * *Cause*: EAN13 strictly requires 13 numeric digits with a valid checksum digit. Passing letters into EAN13 causes validation error.
>    * *Fix*: Use `CODE128` for alphanumeric IDs (e.g. `PROD-01`).

---

## 5. QA Test Scenarios Matrix

Use this matrix to execute manual test suites:

| Test ID | Module | Test Scenario | Steps | Expected Outcome | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-AUTH-01** | Auth | User Login | Enter valid Admin email/password | Successfully logs in, JWT token stored, redirected to `/dashboard`. | |
| **TC-STK-01** | Stock | Add Stock Item | Submit new product with Min Alert = 10 | Stock saved, visible in `/dashboard/products`. | |
| **TC-STK-02** | Stock | Min Stock Alert | Reduce product qty below alert level | Item highlights in red on `/dashboard/stocks/item-alert`. | |
| **TC-PUR-01** | Purchase | Create Purchase | Submit purchase of 50 units for product | Purchase created, Product Stock Qty increases by +50. | |
| **TC-BC-01** | Barcode | Generate Label | Select CODE128, enter value, click Generate | Backend API generates PNG image blob, preview renders. | |
| **TC-BC-02** | Barcode | Download Label | Click Download button on generated barcode | PNG file downloads to browser downloads folder. | |
| **TC-BC-03** | Barcode | Hardware Scan | Scan barcode with USB scanner in POS search | Product ID typed into search field instantly. | |
| **TC-POS-01** | Sales POS | Create Order | Add items, select Customer, pay Cash | Order created, printable invoice modal pops up, stock decreases. | |
| **TC-POS-02** | Sales POS | Tax Toggle | Enable "Apply IGST" switch | Tax recalculates as single IGST line instead of CGST+SGST. | |
| **TC-RET-01** | Returns | Sales Return | Return 1 item from Order with Restock checked | Return record saved, Credit Note issued, stock Qty increases +1. | |
| **TC-SFT-01** | Shift | Shift Open/Close | Open shift with 1000 float, make sale, close shift | Drawer balance calculates expected vs actual cash with discrepancy log. | |

---

## 6. Verification & Support Checklist

Before signing off build versions for production deployment:

* [ ] Verify API Base URL is configured properly in UI `.env` (`VITE_API_URL`).
* [ ] Verify DB Migrations are applied (`dotnet ef database update`).
* [ ] Confirm printer paper layout settings for A4 & 80mm Thermal Receipts.
* [ ] Perform end-to-end dry run: Shift Open $\rightarrow$ Purchase Stock $\rightarrow$ Scan & Sell $\rightarrow$ Return $\rightarrow$ Shift Close.
