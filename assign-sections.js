const fs = require('fs');

let mockData = fs.readFileSync('lib/mockData.ts', 'utf8');
let studentCount = 0;
mockData = mockData.replace(/status: "(Active|On Leave|Suspended)",/g, (match) => {
  studentCount++;
  if (studentCount <= 10) {
    return `sectionId: "sec-a",\n    ${match}`;
  } else {
    return `sectionId: "sec-b",\n    ${match}`;
  }
});

fs.writeFileSync('lib/mockData.ts', mockData);
console.log('Successfully assigned sections. Modified ' + studentCount + ' students.');
