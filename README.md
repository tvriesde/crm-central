# CRM Central

A small-business CRM that runs as a static website. It has no account, server, build step, external library or network dependency. Data is saved in `localStorage` in the browser you are using.

## Run it

Serve this folder with any static file server, then open its address in a modern browser. For example, with Python installed:

```sh
python3 -m http.server 8080
```

Open <http://localhost:8080>. JavaScript and localStorage must be enabled. There is no sample data; start by adding a company or contact.

## Use the CRM

Use the navigation to manage contacts and companies, link contacts to companies, and add leads or opportunities to pipeline stages. Records have detail pages with related activity and sales information. Use **Tasks & activity** to create follow-ups, complete tasks, and log calls, meetings, emails or notes. The dashboard summarizes open pipeline value, upcoming and overdue tasks, and recent activity. Reports summarize current records by stage and won/lost status; optional date filters apply inclusively to expected close dates (undated records appear only when no date filter is set). Opportunity values are displayed as USD; a blank value is treated as zero. Settings lets you configure stages and manage backups.

Contact/company archive hides a record from active lists while retaining its links; use the Archived filter to restore it. Deleting a contact or company asks for confirmation and removes its links from other records without deleting those records. Opportunities left without a linked person/company remain visible and can be edited to add a link. Activities whose last link was deleted stay in the history as “Unlinked” and are marked as such (`unlinkedByDeletion`) in backups; imports reject any other activity without a link, with one exception. Backups from an earlier version lack the marker, so importing a file with unmarked, unlinked activities shows a warning first: accept it only for a file you trust, or cancel to reject the import.

If stored data cannot be loaded at startup, saving is blocked so it is not overwritten. If the browser denied access, allow storage and reload. If the data is damaged, use **Settings** to export it as-is for safekeeping, then import a valid backup to replace it.

## Back up and restore

In **Settings**, choose **Export backup** to download the complete JSON data file. Store it somewhere safe and export backups regularly. **Import backup** validates a complete CRM Central backup before asking you to confirm replacement. Import replaces all CRM data in this browser; export the current data first if you may need it. Invalid, unsupported or canceled imports do not replace the current data. A failed storage write is reported and is not shown as a successful save.

## Important data and privacy limits

Your CRM data is stored in this browser on this device. It is not synchronized across devices or browsers, and clearing browser data can erase it. Export backups regularly. This app does not provide authentication, encryption or protection for sensitive customer data; anyone with access to this browser profile/device may be able to access its CRM data. Do not treat localStorage as secure storage. If browser storage is unavailable or full, changes cannot be saved and the app reports the failure.
