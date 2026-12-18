const fs = require('fs');

let content = fs.readFileSync('components/MentorDashboard.tsx', 'utf8');

// Replace specific globalStudents usages with myStudents
content = content.replace(/const totalStudents = globalStudents.length;/g, 'const totalStudents = myStudents.length;');
content = content.replace(/const absentCount = globalStudents.filter/g, 'const absentCount = myStudents.filter');
content = content.replace(/const filteredStudents = globalStudents.filter\(/g, 'const filteredStudents = myStudents.filter(');
content = content.replace(/const activeStudents = globalStudents.filter\(/g, 'const activeStudents = myStudents.filter(');
content = content.replace(/\{globalStudents\.filter/g, '{myStudents.filter');
content = content.replace(/totalPeriods = globalStudents\.length/g, 'totalPeriods = myStudents.length');
content = content.replace(/globalStudents\.forEach/g, 'myStudents.forEach');
content = content.replace(/All \(\{globalStudents\.length\}\)/g, 'All ({myStudents.length})');
content = content.replace(/\{globalStudents\n/g, '{myStudents\n');
content = content.replace(/<span className="font-bold">\{globalStudents\.length\}<\/span>/g, '<span className="font-bold">{myStudents.length}</span>');

fs.writeFileSync('components/MentorDashboard.tsx', content);
