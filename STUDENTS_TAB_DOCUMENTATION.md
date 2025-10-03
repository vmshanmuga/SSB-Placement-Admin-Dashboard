# Students Tab - Complete Documentation

## Overview
The Students Tab is a comprehensive student management interface for the SSB Placement Admin Dashboard. It provides detailed tracking, filtering, and analysis of student placement activities.

---

## Features

### 📊 Dashboard Statistics
Quick overview cards showing:
- **Total Students**: Current count of filtered students
- **Placed Students**: Number and percentage of placed students
- **In Progress**: Students actively applying
- **Avg Applications**: Average number of applications per student
- **Avg CGPA**: Average CGPA of students

### 🔍 Advanced Search & Filtering

#### Search Bar
- Search by:
  - Student name
  - Email address
  - Roll number
  - Phone number
- Real-time filtering as you type

#### Time-Based Filters
- **All Time**: Show all student data
- **Today**: Applications updated today
- **This Week**: Last 7 days
- **This Month**: Last 30 days
- **Custom Range**: Select specific date range with date pickers

#### Additional Filters
1. **Status Filter**
   - All Statuses
   - Placed
   - In Progress
   - Not Placed
   - Withdrawn

2. **Company Filter**
   - Dynamically populated from all companies in student applications
   - Filter students who applied to specific companies

3. **CTC Range Filter**
   - Min CTC (in LPA)
   - Max CTC (in LPA)
   - Only shows placed students within range

### 📋 Student List View

#### Table Columns
1. **Student Information**
   - Name
   - Roll Number

2. **Contact Details**
   - Email (with icon)
   - Phone (with icon)

3. **Academic Information**
   - Branch and Batch
   - CGPA

4. **Current Status**
   - Visual status badges with icons:
     - ✓ Placed (Green)
     - ⏰ In Progress (Blue)
     - ⚠ Not Placed (Gray)
     - ✗ Withdrawn (Red)

5. **Application Statistics**
   - Total applications
   - Internship applications count
   - Full-time applications count

6. **Placement Details** (if placed)
   - Company name
   - Role
   - CTC (highlighted in green)

7. **Actions**
   - "View Details" button to open modal

#### Sorting Capabilities
Click column headers to sort by:
- **Name** (A-Z / Z-A)
- **Applications** (Low to High / High to Low)
- **Status** (Alphabetical)
- **CGPA** (Low to High / High to Low)
- **Last Active** (Recent to Oldest / Oldest to Recent)

Visual indicators show current sort column and direction (↑/↓)

### 👤 Student Detail Modal

Comprehensive view opened when clicking "View Details" button.

#### Sections:

1. **Quick Info Cards**
   - Roll Number
   - CGPA
   - Branch
   - Phone
   - Batch
   - Current Status

2. **Preferences**
   - Preferred Role 1 & 2 (with badges)
   - Preferred Locations (with map pin icons)

3. **Placement Summary** (if placed)
   - Highlighted in green background
   - Company, Role, CTC, Type (Internship/Full-time)

4. **All Applications**
   Detailed list of every application including:
   - Company name (with building icon)
   - Role and role tag (Internship/Full-time badge)
   - Application status
   - CTC/Stipend
   - Applied date
   - Last updated date
   - Next step (if any) - highlighted

### 📥 Export Functionality

**Export to CSV** button downloads:
- All filtered students data
- Includes columns:
  - Name, Email, Phone
  - Roll Number, Branch, CGPA, Batch
  - Status, Total Applications
  - Placed Company, Role, CTC
- Filename: `students-YYYY-MM-DD.csv`
- Opens automatically in spreadsheet applications

### 🔄 Refresh Data

Manual refresh button to reload student data from backend.

---

## Data Structure

### Student Object
```typescript
{
  id: string;
  name: string;
  email: string;
  phone?: string;
  rollNumber?: string;
  branch?: string;
  cgpa?: string;
  batch?: string;
  currentStatus: 'Placed' | 'In Progress' | 'Not Placed' | 'Withdrawn';
  totalApplications: number;
  internshipApplications: number;
  fullTimeApplications: number;
  placedCompany?: string;
  placedRole?: string;
  placedCTC?: string;
  placedType?: 'Internship' | 'Full-time';
  applications: StudentApplication[];
  preferences?: {
    role1?: string;
    role2?: string;
    preferredLocations?: string[];
  };
  lastActive?: string;
}
```

### Student Application Object
```typescript
{
  id: string;
  company: string;
  role: string;
  roleTag?: string;
  status: string;
  ctc?: string;
  stipend?: string;
  appliedDate: string;
  lastUpdated: string;
  nextStep?: string;
  offerDetails?: {
    ctc?: string;
    joiningDate?: string;
    location?: string;
  };
}
```

---

## User Interface

### Color Coding
- **Primary**: Action buttons, key metrics
- **Green**: Placed status, CTC values, success states
- **Blue**: In Progress status
- **Gray**: Not Placed status
- **Red**: Withdrawn status
- **Background/Surface**: Maintains theme consistency

### Icons Used
- 👥 Users: Student count, student profile
- ✓ CheckCircle: Placed status, success
- ⏰ Clock: In Progress, next steps
- ⚠ AlertCircle: Not Placed
- ✗ XCircle: Withdrawn
- 🏢 Building: Company information
- 📧 Mail: Email addresses
- 📱 Phone: Phone numbers
- 📍 MapPin: Locations
- 💼 Briefcase: Applications, roles
- 💰 DollarSign: CTC/Salary
- 🎯 Target: Preferences
- 🏆 Award: CGPA, achievements
- 📄 FileText: Documents, branch info
- 📊 Activity: Last active

### Responsive Design
- **Desktop**: Full table view with all columns
- **Tablet**: Optimized column widths
- **Mobile**: Stacked card layout (to be implemented)

---

## Integration Points

### Backend API
**✅ FULLY INTEGRATED** with Google Apps Script backend!

The Students Tab now fetches **real data** from your Google Sheets "Dashboard companies" spreadsheet using the same API as the Overview page.

#### How It Works:
1. Fetches data from `getFilteredData` API endpoint for all three tabs (all, internship, full-time)
2. Processes and groups records by student email
3. Calculates statistics (total applications, internship/full-time counts)
4. Determines student status based on application statuses
5. Extracts placement information from "Offered" or "Accepted" applications

#### Data Mapping:
The component intelligently maps various spreadsheet column names:
- **Student Info**: `studentName/name`, `studentEmail/email`, `rollNumber/rollNo`
- **Academic**: `branch/department`, `cgpa/gpa`, `batch/graduationYear`
- **Contact**: `phone/contactNumber`
- **Preferences**: `rolePreferred1`, `rolePreferred2`, `preferredLocations`
- **Application**: `company`, `role/position`, `type/roleType`, `status`
- **CTC**: `ctc/compensation`, `offerCTC`, `stipend`
- **Dates**: `timestamp`, `appliedDate`, `lastUpdated`

#### No Backend Changes Needed!
The existing Google Apps Script backend already provides all necessary data through the `getFilteredData` action. No new endpoints required!

---

## Performance Optimizations

1. **useMemo Hooks**
   - Filtered students calculated only when dependencies change
   - Statistics calculated from filtered data
   - Unique companies list cached

2. **Efficient Filtering**
   - Multiple filters applied in sequence
   - Short-circuit evaluation where possible

3. **Lazy Loading**
   - Modal content only rendered when opened
   - Applications list virtualized for large datasets

---

## Future Enhancements

### Planned Features
1. **Bulk Actions**
   - Select multiple students
   - Bulk export
   - Bulk email notifications

2. **Advanced Analytics**
   - Student performance metrics
   - Application success rates
   - Timeline visualization

3. **Communication**
   - Email students directly
   - SMS notifications
   - WhatsApp integration

4. **Document Management**
   - Upload/view resumes
   - Offer letters
   - Certificates

5. **Custom Fields**
   - Admin-defined additional fields
   - Custom tags/labels

6. **Import Functionality**
   - Bulk import from CSV/Excel
   - Data validation
   - Conflict resolution

---

## Usage Examples

### Find all placed students in Google
1. Click "Filters" button
2. Set Status: "Placed"
3. Set Company: "Google"
4. View results

### Export students with CGPA > 8.5
1. Sort by CGPA (descending)
2. Visually identify or use filters
3. Click "Export" to download CSV

### Track student application progress
1. Search for student by name/email
2. Click "View Details"
3. Review all applications and their statuses
4. Check "Next Step" for pending actions

### Monitor this week's activity
1. Set Time Period: "This Week"
2. View filtered students with recent updates
3. Review their latest applications

---

## Keyboard Shortcuts (Future)
- `Ctrl/Cmd + F`: Focus search bar
- `Ctrl/Cmd + E`: Export data
- `Ctrl/Cmd + R`: Refresh data
- `Escape`: Close modal

---

## Accessibility
- ARIA labels on interactive elements
- Keyboard navigation support
- Screen reader friendly
- High contrast mode compatible

---

## Browser Compatibility
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

---

## Support & Troubleshooting

### Common Issues

**Students not loading**
- Check internet connection
- Verify backend API is running
- Check browser console for errors

**Filters not working**
- Clear filters and try again
- Refresh the page
- Check filter criteria

**Export not downloading**
- Check browser download settings
- Ensure popup blocker is disabled
- Verify sufficient disk space

---

## Version History
- **v1.0.0** (Oct 2025): Initial release with comprehensive features

---

## Credits
Built with ❤️ using React, TypeScript, and Tailwind CSS
