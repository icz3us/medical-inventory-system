# Medical Inventory System Setup Guide

## Overview
This is a role-based medical inventory management system built with Next.js and Supabase. It provides three different dashboards for different user roles:

- **Hospital Administrators**: Full system access with CRUD operations
- **Supply Chain Officers**: Inventory management and request approval
- **Pharmacists/Nurses**: Request supplies and view inventory

## Features
- Role-based access control
- Inventory management (Add, Edit, View, Delete items)
- Request system for staff
- Real-time stock monitoring
- Modern UI with shadcn/ui components

## Prerequisites
- Node.js 18+ installed
- Supabase account and project

## Setup Instructions

### 1. Clone and Install Dependencies
```bash
npm install
```

### 2. Supabase Setup

#### Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your project URL and anon key from the project settings

#### Create Database Tables
Run these SQL commands in your Supabase SQL editor:

```sql
-- Create users table
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('hospital_administrator', 'supply_chain_officer', 'pharmacist', 'nurse')),
  email TEXT UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create inventory_items table
CREATE TABLE inventory_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  quantity INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL,
  unit TEXT NOT NULL,
  expiry_date DATE,
  supplier TEXT,
  cost_per_unit DECIMAL(10,2),
  min_threshold INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create requests table
CREATE TABLE requests (
  id TEXT PRIMARY KEY,
  item_id TEXT REFERENCES inventory_items(id),
  requester_id TEXT REFERENCES users(id),
  quantity_requested INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'rejected')),
  request_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  approved_date TIMESTAMP WITH TIME ZONE,
  department TEXT,
  reason TEXT
);

-- Insert sample data
INSERT INTO users (id, name, role, email) VALUES
('ADMIN001', 'John Smith', 'hospital_administrator', 'admin@hospital.com'),
('ADMIN002', 'Sarah Johnson', 'hospital_administrator', 'admin2@hospital.com'),
('ADMIN003', 'Mike Davis', 'hospital_administrator', 'admin3@hospital.com'),
('SUPPLY001', 'Lisa Wilson', 'supply_chain_officer', 'supply@hospital.com'),
('SUPPLY002', 'Tom Brown', 'supply_chain_officer', 'supply2@hospital.com'),
('SUPPLY003', 'Emma Garcia', 'supply_chain_officer', 'supply3@hospital.com'),
('PHARM001', 'Dr. Robert Lee', 'pharmacist', 'pharm@hospital.com'),
('PHARM002', 'Nurse Jane Doe', 'nurse', 'nurse@hospital.com'),
('PHARM003', 'Dr. Maria Rodriguez', 'pharmacist', 'pharm2@hospital.com');

INSERT INTO inventory_items (id, name, description, quantity, category, unit, expiry_date, supplier, cost_per_unit, min_threshold) VALUES
('ITEM001', 'Paracetamol 500mg', 'Pain relief medication', 500, 'medication', 'tablets', '2025-12-31', 'MedSupply Co.', 0.25, 100),
('ITEM002', 'Surgical Gloves', 'Disposable surgical gloves', 1000, 'equipment', 'pairs', '2026-06-30', 'MedEquip Inc.', 0.15, 200),
('ITEM003', 'Bandages', 'Sterile bandages for wound care', 200, 'supplies', 'boxes', '2025-08-15', 'HealthSupply Ltd.', 2.50, 75),
('ITEM004', 'Insulin Vials', 'Fast-acting insulin for diabetes', 50, 'medication', 'vials', '2025-03-20', 'PharmaCorp', 15.00, 10),
('ITEM005', 'Syringes 10ml', 'Sterile disposable syringes', 300, 'equipment', 'pieces', '2026-01-10', 'MedEquip Inc.', 0.75, 50);
```

### 3. Environment Configuration
Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Replace the values with your actual Supabase project URL and anon key.

### 4. Run the Application
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Sample Access IDs

### Hospital Administrators
- ADMIN001
- ADMIN002  
- ADMIN003

### Supply Chain Officers
- SUPPLY001
- SUPPLY002
- SUPPLY003

### Pharmacists / Nurses
- PHARM001
- PHARM002
- PHARM003

## Deployment

### Deploy to Vercel
1. Push your code to GitHub
2. Connect your GitHub repository to Vercel
3. Add your environment variables in Vercel dashboard
4. Deploy

### Deploy to GitHub Pages
1. Update `next.config.mjs` for static export:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true
  }
}

export default nextConfig
```

2. Build and deploy:
```bash
npm run build
```

## Features by Role

### Hospital Administrator
- View all inventory items
- Add new items to inventory
- Edit existing items
- Delete items
- Monitor system statistics
- View all requests and approvals

### Supply Chain Officer
- Manage inventory levels
- Set minimum thresholds
- Approve/reject supply requests
- Add new inventory items
- Monitor low stock alerts
- Track procurement

### Pharmacist/Nurse
- View available inventory
- Request supplies
- Track request status
- Search inventory items
- View stock levels

## Technology Stack
- **Frontend**: Next.js 15, React 19
- **UI Components**: shadcn/ui, Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Icons**: Lucide React
- **Styling**: Tailwind CSS with neutral color scheme

## 🚀 Deployment

### Vercel Deployment (Recommended)
1. Push your code to GitHub
2. Connect your GitHub repository to Vercel
3. Add environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

**Note:** The application is configured to work without Supabase environment variables during build time. If you don't set up Supabase, the app will use mock data.

### Environment Variables Setup
Create a `.env.local` file in your project root:
```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

### Troubleshooting Deployment
- **Build Error**: The app is now configured to handle missing Supabase credentials gracefully
- **Prerendering Error**: Added `export const dynamic = 'force-dynamic'` to prevent static generation issues
- **Environment Variables**: The app will fall back to mock data if Supabase is not configured

## Support
For issues or questions, please check the documentation or create an issue in the repository.
