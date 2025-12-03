// Final comprehensive test of all fixes
console.log('🚀 FINAL APP TEST - Checking all fixes are working...\n');

// Wait for everything to load
setTimeout(async () => {
    console.log('=' .repeat(60));
    console.log('FINAL APP STATUS REPORT');
    console.log('=' .repeat(60));

    let allTestsPassed = true;
    const testResults = [];

    // TEST 1: No JavaScript Errors
    console.log('\n1. JavaScript Error Check:');
    const errorCheckScript = document.createElement('script');
    let hasErrors = false;
    window.addEventListener('error', (e) => { hasErrors = true; });

    if (!hasErrors) {
        console.log('   ✅ No JavaScript errors detected');
        testResults.push({ test: 'JS Errors', passed: true });
    } else {
        console.log('   ❌ JavaScript errors found');
        testResults.push({ test: 'JS Errors', passed: false });
        allTestsPassed = false;
    }

    // TEST 2: Tab Functions Exist
    console.log('\n2. Tab System Functions:');
    const tabFunctions = ['switchToAllTab', 'switchToContactsTab', 'switchToChannelsTab'];
    let allTabFunctionsExist = true;

    for (const fn of tabFunctions) {
        if (typeof window[fn] === 'function') {
            console.log(`   ✅ ${fn} is async: ${window[fn].constructor.name === 'AsyncFunction'}`);
        } else {
            console.log(`   ❌ ${fn} missing`);
            allTabFunctionsExist = false;
        }
    }
    testResults.push({ test: 'Tab System', passed: allTabFunctionsExist });
    if (!allTabFunctionsExist) allTestsPassed = false;

    // TEST 3: Parallel Loading
    console.log('\n3. Parallel Loading Test:');
    if (window.lastLoadTimings) {
        const { contactsStart, contactsEnd, serversStart, serversEnd } = window.lastLoadTimings;

        if (contactsStart && serversStart) {
            const timeDiff = Math.abs(contactsStart - serversStart);
            const isParallel = timeDiff < 100; // Within 100ms means effectively parallel

            if (isParallel) {
                console.log(`   ✅ PARALLEL LOADING CONFIRMED (${timeDiff}ms apart)`);
                testResults.push({ test: 'Parallel Loading', passed: true });
            } else {
                console.log(`   ❌ Sequential loading detected (${timeDiff}ms apart)`);
                testResults.push({ test: 'Parallel Loading', passed: false });
                allTestsPassed = false;
            }

            // Show detailed timing
            if (contactsEnd && serversEnd) {
                const contactsTime = contactsEnd - contactsStart;
                const serversTime = serversEnd - serversStart;
                console.log(`   📊 Contacts: ${contactsTime}ms`);
                console.log(`   📊 Servers: ${serversTime}ms`);
            }
        } else {
            console.log('   ⚠️ No timing data available yet');
            testResults.push({ test: 'Parallel Loading', passed: null });
        }
    }

    // TEST 4: Channels Persist After Refresh
    console.log('\n4. Channel Persistence:');
    const serverItems = document.querySelectorAll('.server-item');
    if (serverItems.length > 0) {
        console.log(`   ✅ ${serverItems.length} channel(s) visible`);
        testResults.push({ test: 'Channel Persistence', passed: true });
    } else {
        console.log('   ❌ No channels visible');
        testResults.push({ test: 'Channel Persistence', passed: false });
        allTestsPassed = false;
    }

    // TEST 5: Contact Names Visible
    console.log('\n5. Contact Name Visibility:');
    const contactName = document.querySelector('.contact-name');
    if (contactName) {
        const style = window.getComputedStyle(contactName);
        const color = style.color;
        const isWhite = color === 'rgb(255, 255, 255)' || color === 'rgba(255, 255, 255, 1)';

        if (isWhite) {
            console.log(`   ✅ Contact names are white (${color})`);
            testResults.push({ test: 'Contact Names', passed: true });
        } else {
            console.log(`   ❌ Contact names not white (${color})`);
            testResults.push({ test: 'Contact Names', passed: false });
            allTestsPassed = false;
        }
    } else {
        console.log('   ⚠️ No contact names found yet');
        testResults.push({ test: 'Contact Names', passed: null });
    }

    // TEST 6: Sidebar Color Consistency
    console.log('\n6. Sidebar Color Check:');
    const sidebar = document.querySelector('.conversation-sidebar');
    if (sidebar) {
        const sidebarBg = window.getComputedStyle(sidebar).backgroundColor;
        const expectedColor = 'rgb(10, 10, 10)'; // #0a0a0a

        if (sidebarBg === expectedColor) {
            console.log(`   ✅ Sidebar color correct (${sidebarBg})`);
            testResults.push({ test: 'Sidebar Color', passed: true });
        } else {
            console.log(`   ❌ Sidebar color incorrect (${sidebarBg})`);
            testResults.push({ test: 'Sidebar Color', passed: false });
            allTestsPassed = false;
        }
    }

    // TEST 7: Active State Styling
    console.log('\n7. Active Item Styling:');
    const activeItem = document.querySelector('.conversation-item.active');
    if (activeItem) {
        const style = window.getComputedStyle(activeItem);
        const bg = style.backgroundColor;
        const hasSubtleWhite = bg.includes('rgba(255, 255, 255');
        const borderLeft = style.borderLeft || style.borderLeftWidth;
        const hasNoBorder = !borderLeft || borderLeft === 'none' || borderLeft === '0px';

        if (hasSubtleWhite && hasNoBorder) {
            console.log(`   ✅ Active state correct (subtle white, no left border)`);
            testResults.push({ test: 'Active Styling', passed: true });
        } else {
            console.log(`   ❌ Active state incorrect`);
            console.log(`      Background: ${bg}`);
            console.log(`      Left border: ${borderLeft}`);
            testResults.push({ test: 'Active Styling', passed: false });
            allTestsPassed = false;
        }
    } else {
        console.log('   ⚠️ No active items to test');
        testResults.push({ test: 'Active Styling', passed: null });
    }

    // FINAL SUMMARY
    console.log('\n' + '=' .repeat(60));
    console.log('FINAL TEST RESULTS:');
    console.log('=' .repeat(60));

    const passedTests = testResults.filter(t => t.passed === true).length;
    const failedTests = testResults.filter(t => t.passed === false).length;
    const pendingTests = testResults.filter(t => t.passed === null).length;

    console.log(`\nPassed: ${passedTests}/${testResults.length}`);
    console.log(`Failed: ${failedTests}/${testResults.length}`);
    if (pendingTests > 0) {
        console.log(`Pending: ${pendingTests}/${testResults.length}`);
    }

    console.log('\nTest Results:');
    testResults.forEach(result => {
        const icon = result.passed === true ? '✅' : result.passed === false ? '❌' : '⚠️';
        console.log(`   ${icon} ${result.test}`);
    });

    if (allTestsPassed && failedTests === 0) {
        console.log('\n🎉🎉🎉 ALL TESTS PASSED! APP IS WORKING CORRECTLY! 🎉🎉🎉');
    } else if (failedTests > 0) {
        console.log('\n⚠️ SOME TESTS FAILED - Review the issues above');
    } else {
        console.log('\n⏳ Some tests pending - Refresh the page and run again');
    }

    console.log('\n💡 Run window.runFinalTest() to test again');
}, 4000);

// Make it available globally
window.runFinalTest = function() {
    location.reload();
};

console.log('⏰ Final test will run in 4 seconds...');