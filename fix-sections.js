const fs = require('fs');

let mockData = fs.readFileSync('lib/mockData.ts', 'utf8');
// remove sectionId from Section objects
mockData = mockData.replace(/sectionId: "sec-b",\n\s+status: "(Active|Pending|Critical)"/g, (match, p1) => {
  return `status: "${p1}"`;
});

fs.writeFileSync('lib/mockData.ts', mockData);
