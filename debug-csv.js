// Debug CSV parsing to understand the data structure
const csv = require('csv-parser');
const fs = require('fs');
const { Readable } = require('stream');

async function debugCSV(filePath) {
  console.log('🔍 Debugging CSV file:', filePath);
  
  const results = [];
  
  try {
    const stream = fs.createReadStream(filePath);
    
    await new Promise((resolve, reject) => {
      stream
        .pipe(csv())
        .on('data', (data) => {
          results.push(data);
          // Log first 3 rows for debugging
          if (results.length <= 3) {
            console.log(`\n📊 Row ${results.length}:`);
            console.log('Raw data:', data);
            console.log('Keys:', Object.keys(data));
            console.log('Values:', Object.values(data));
          }
        })
        .on('end', resolve)
        .on('error', reject);
    });

    console.log(`\n📈 Total rows: ${results.length}`);
    
    if (results.length > 0) {
      console.log('\n🔍 Column Analysis:');
      const firstRow = results[0];
      Object.keys(firstRow).forEach(key => {
        const sampleValues = results.slice(0, 3).map(row => row[key]);
        console.log(`  ${key}: [${sampleValues.join(', ')}]`);
      });
    }

    // Test parsing logic
    console.log('\n🧪 Testing parsing logic:');
    for (let i = 0; i < Math.min(3, results.length); i++) {
      const row = results[i];
      console.log(`\nRow ${i + 1} parsing test:`);
      
      const studentId = (row.studentId || row.student_id || row['Student ID'] || row['student_id'] || '').toString().trim();
      const firstName = (row.firstName || row.first_name || row['First Name'] || row['first_name'] || '').toString().trim();
      const semesterStr = (row.semester || row['Semester'] || '').toString().trim();
      const yearStr = (row.year || row['Year'] || '').toString().trim();
      
      console.log(`  studentId: "${studentId}" (${studentId ? 'OK' : 'MISSING'})`);
      console.log(`  firstName: "${firstName}" (${firstName ? 'OK' : 'MISSING'})`);
      console.log(`  semester: "${semesterStr}" -> ${parseInt(semesterStr)} (${!isNaN(parseInt(semesterStr)) ? 'OK' : 'INVALID'})`);
      console.log(`  year: "${yearStr}" -> ${parseInt(yearStr)} (${!isNaN(parseInt(yearStr)) ? 'OK' : 'INVALID'})`);
    }

  } catch (error) {
    console.error('❌ Error reading CSV:', error.message);
  }
}

// Run debug if file path provided
if (process.argv[2]) {
  debugCSV(process.argv[2]);
} else {
  console.log('Usage: node debug-csv.js <csv-file-path>');
  console.log('Example: node debug-csv.js sample-students.csv');
}

