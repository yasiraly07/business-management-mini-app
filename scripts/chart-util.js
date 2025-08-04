// scripts/chart-util.js

let salesChart = null;

function createSalesChart(salesData, expensesData) {
    const ctx = document.getElementById('sales-chart').getContext('2d');

    const labels = [...new Set([...salesData.map(s => s.date), ...expensesData.map(e => e.date)])].sort();
    
    const salesByDate = labels.map(label => {
        return salesData
            .filter(s => s.date === label)
            .reduce((sum, s) => sum + s.total, 0);
    });

    const expensesByDate = labels.map(label => {
        return expensesData
            .filter(e => e.date === label)
            .reduce((sum, e) => sum + e.amount, 0);
    });

    if (salesChart) {
        salesChart.destroy();
    }

    salesChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Sales (PKR)',
                data: salesByDate,
                borderColor: 'rgba(75, 192, 192, 1)',
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                fill: true,
            },
            {
                label: 'Expenses (PKR)',
                data: expensesByDate,
                borderColor: 'rgba(255, 99, 132, 1)',
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                fill: true,
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}