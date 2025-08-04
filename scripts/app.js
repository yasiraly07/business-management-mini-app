// scripts/app.js

document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('main-content');
  const links = document.querySelectorAll('[data-view]');
  const views = document.querySelectorAll('.view');
  const mainHeader = document.querySelector('.main-header h1');

  // --- Data State ---
  let state = {
    products: [],
    customers: [],
    expenses: [],
    invoices: [],
    editingId: null,
    currentInvoiceItems: [],
  };

  // --- Navigation ---
  function showView(viewId) {
    views.forEach(view => view.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
    mainHeader.textContent = viewId.charAt(0).toUpperCase() + viewId.slice(1);
    sidebar.classList.remove('active');

    if (viewId === 'invoices') {
      populateInvoiceForm();
      renderInvoices();
    }
    if(viewId === 'dashboard') {
        updateDashboard();
    }
  }

  links.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const viewId = e.currentTarget.getAttribute('data-view');
      showView(viewId);
    });
  });

  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('active');
  });

  // --- Modals ---
  const productModal = document.getElementById('product-modal');
  const customerModal = document.getElementById('customer-modal');
  const expenseModal = document.getElementById('expense-modal');
  const modals = [productModal, customerModal, expenseModal];

  function openModal(modal) {
    modal.style.display = 'block';
  }

  function closeModal(modal) {
    modal.style.display = 'none';
    state.editingId = null;
    modal.querySelector('form').reset();
  }

  document.getElementById('add-product-btn').addEventListener('click', () => openModal(productModal));
  document.getElementById('add-customer-btn').addEventListener('click', () => openModal(customerModal));
  document.getElementById('add-expense-btn').addEventListener('click', () => openModal(expenseModal));

  modals.forEach(modal => {
    modal.querySelector('.close-btn').addEventListener('click', () => closeModal(modal));
  });

  window.addEventListener('click', (e) => {
    if (modals.includes(e.target)) {
      closeModal(e.target);
    }
  });

  // --- Forms ---
  document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('product-name').value;
    const price = parseFloat(document.getElementById('product-price').value);
    const quantity = parseInt(document.getElementById('product-quantity').value);

    const productData = { name, price, quantity };

    if (state.editingId) {
      productData.id = state.editingId;
      await addToDB('products', productData);
      showToast('Product updated successfully!');
    } else {
      await addToDB('products', { ...productData, id: Date.now() });
      showToast('Product added successfully!');
    }
    
    await loadState();
    renderProducts();
    updateDashboard();
    closeModal(productModal);
  });

  document.getElementById('customer-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('customer-name').value;
    const contact = document.getElementById('customer-contact').value;

    const customerData = { name, contact };
    
    if (state.editingId) {
        customerData.id = state.editingId
        await addToDB('customers', customerData);
        showToast('Customer updated successfully!');
    } else {
        await addToDB('customers', { ...customerData, id: Date.now() });
        showToast('Customer added successfully!');
    }

    await loadState();
    renderCustomers();
    updateDashboard();
    closeModal(customerModal);
  });

  document.getElementById('expense-form-modal').addEventListener('submit', async (e) => {
    e.preventDefault();
    const date = document.getElementById('expense-date').value;
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const category = document.getElementById('expense-category').value;

    const expenseData = { date, amount, category };

    if (state.editingId) {
        expenseData.id = state.editingId;
        await addToDB('expenses', expenseData);
        showToast('Expense updated successfully!');
    } else {
        await addToDB('expenses', { ...expenseData, id: Date.now() });
        showToast('Expense added successfully!');
    }

    await loadState();
    renderExpenses();
    updateDashboard();
    closeModal(expenseModal);
  });

  document.getElementById('invoice-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const customerId = parseInt(document.getElementById('invoice-customer-select').value);
    const dueDate = document.getElementById('invoice-due-date').value;
    const status = document.getElementById('invoice-status-select').value;

    if (!customerId || state.currentInvoiceItems.length === 0 || !dueDate) {
      showToast('Please select a customer, add products, and set a due date.');
      return;
    }

    const customer = state.customers.find(c => c.id === customerId);
    const products = [...state.currentInvoiceItems];
    const total = products.reduce((sum, p) => sum + p.price * p.quantity, 0);

    const invoice = {
      id: Date.now(),
      customer,
      products,
      total,
      dueDate,
      status: status, // Use the selected status
      date: new Date().toISOString().split('T')[0],
    };

    // Update inventory
    for (const item of products) {
        const productInStock = state.products.find(p => p.id === item.id);
        if (productInStock) {
            productInStock.quantity -= item.quantity;
            await addToDB('products', productInStock);
        }
    }

    await addToDB('invoices', invoice);
    await loadState();

    renderProducts();
    renderInvoices();
    updateDashboard();
    renderInvoicePreview(invoice);
    showToast('Invoice generated successfully!');
    
    state.currentInvoiceItems = [];
    renderInvoiceItems();
    e.target.reset();
  });

  // --- Tables ---
  function renderProducts(filter = '') {
    const tableBody = document.querySelector('#product-table tbody');
    tableBody.innerHTML = '';
    const filteredProducts = state.products.filter(p => p.name.toLowerCase().includes(filter.toLowerCase()));

    filteredProducts.forEach(product => {
      const row = document.createElement('tr');
      row.dataset.id = product.id;
      row.innerHTML = `
        <td>${product.name}</td>
        <td>PKR ${product.price}</td>
        <td>${product.quantity}</td>
        <td>
          <button class="action-btn edit-product" data-id="${product.id}"><img src="images/edit.svg" alt="Edit"></button>
          <button class="action-btn delete-product" data-id="${product.id}"><img src="images/delete.svg" alt="Delete"></button>
        </td>
      `;
      tableBody.appendChild(row);
    });
  }

  function renderCustomers(filter = '') {
    const tableBody = document.querySelector('#customer-table tbody');
    tableBody.innerHTML = '';
     const filteredCustomers = state.customers.filter(c => c.name.toLowerCase().includes(filter.toLowerCase()));

    filteredCustomers.forEach(customer => {
      const row = document.createElement('tr');
      row.dataset.id = customer.id;
      row.innerHTML = `
        <td>${customer.name}</td>
        <td>${customer.contact}</td>
        <td>
          <button class="action-btn edit-customer" data-id="${customer.id}"><img src="images/edit.svg" alt="Edit"></button>
          <button class="action-btn delete-customer" data-id="${customer.id}"><img src="images/delete.svg" alt="Delete"></button>
        </td>
      `;
      tableBody.appendChild(row);
    });
  }

  function renderExpenses(filter = '') {
    const tableBody = document.querySelector('#expense-table tbody');
    tableBody.innerHTML = '';
    const filteredExpenses = state.expenses.filter(e => e.category.toLowerCase().includes(filter.toLowerCase()));

    filteredExpenses.forEach(expense => {
      const row = document.createElement('tr');
      row.dataset.id = expense.id;
      row.innerHTML = `
        <td>${expense.date}</td>
        <td>PKR ${expense.amount}</td>
        <td>${expense.category}</td>
        <td>
          <button class="action-btn edit-expense" data-id="${expense.id}"><img src="images/edit.svg" alt="Edit"></button>
          <button class="action-btn delete-expense" data-id="${expense.id}"><img src="images/delete.svg" alt="Delete"></button>
        </td>
      `;
      tableBody.appendChild(row);
    });
  }
  
   function renderInvoices() {
    const tableBody = document.querySelector('#invoice-table tbody');
    tableBody.innerHTML = '';
    state.invoices.forEach(invoice => {
        const row = document.createElement('tr');
        row.dataset.id = invoice.id;
        row.innerHTML = `
            <td>${invoice.id}</td>
            <td>${invoice.customer.name}</td>
            <td>${invoice.date}</td>
            <td>PKR ${invoice.total.toFixed(2)}</td>
            <td>
              <select class="invoice-status-select" data-id="${invoice.id}">
                <option value="unpaid" ${invoice.status === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                <option value="paid" ${invoice.status === 'paid' ? 'selected' : ''}>Paid</option>
              </select>
            </td>
            <td>
                <button class="action-btn view-invoice" data-id="${invoice.id}"><img src="images/reports.svg" alt="View"></button>
                <button class="action-btn delete-invoice" data-id="${invoice.id}"><img src="images/delete.svg" alt="Delete"></button>
            </td>
        `;
        tableBody.appendChild(row);
    });
  }


  // --- Search ---
  document.getElementById('product-search').addEventListener('input', (e) => renderProducts(e.target.value));
  document.getElementById('customer-search').addEventListener('input', (e) => renderCustomers(e.target.value));
  document.getElementById('expense-search').addEventListener('input', (e) => renderExpenses(e.target.value));

  // --- Invoice ---
  function populateInvoiceForm() {
    const customerSelect = document.getElementById('invoice-customer-select');
    const productSelect = document.getElementById('invoice-product-select');
    customerSelect.innerHTML = '<option value="" disabled selected>Select Customer</option>';
    productSelect.innerHTML = '<option value="" disabled selected>Select Product</option>';

    state.customers.forEach(c => {
      const option = document.createElement('option');
      option.value = c.id;
      option.textContent = c.name;
      customerSelect.appendChild(option);
    });

    state.products.forEach(p => {
        if (p.quantity > 0) { // Only show products with stock
            const option = document.createElement('option');
            option.value = p.id;
            option.textContent = `${p.name} - PKR ${p.price} (Qty: ${p.quantity})`;
            productSelect.appendChild(option);
        }
    });
  }

  document.getElementById('add-to-invoice-btn').addEventListener('click', () => {
    const productId = parseInt(document.getElementById('invoice-product-select').value);
    const quantity = parseInt(document.getElementById('invoice-item-quantity').value);
    if (!productId || !quantity || quantity <= 0) return;

    const product = state.products.find(p => p.id === productId);
    if (quantity > product.quantity) {
        showToast('Not enough stock available.');
        return;
    }

    const existingItem = state.currentInvoiceItems.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        state.currentInvoiceItems.push({ ...product, quantity });
    }
    
    renderInvoiceItems();
  });

  function renderInvoiceItems() {
    const list = document.getElementById('invoice-items-list');
    list.innerHTML = '';
    state.currentInvoiceItems.forEach((item, index) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span>${item.name} (Qty: ${item.quantity}) - PKR ${item.price * item.quantity}</span>
        <button type="button" class="remove-item-btn" data-index="${index}">&times;</button>
      `;
      list.appendChild(li);
    });
  }

  document.getElementById('invoice-items-list').addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-item-btn')) {
      const index = parseInt(e.target.dataset.index);
      state.currentInvoiceItems.splice(index, 1);
      renderInvoiceItems();
    }
  });

  function renderInvoicePreview(invoice) {
    const preview = document.getElementById('invoice-preview');
    preview.innerHTML = `
      <h3>Invoice #${invoice.id}</h3>
      <p><strong>Customer:</strong> ${invoice.customer.name}</p>
      <p><strong>Date:</strong> ${invoice.date}</p>
      <p><strong>Due Date:</strong> ${invoice.dueDate}</p>
      <p><strong>Status:</strong> ${invoice.status}</p>
      <h4>Products:</h4>
      <ul>
        ${invoice.products.map(p => `<li>${p.name} (Qty: ${p.quantity}) - PKR ${p.price * p.quantity}</li>`).join('')}
      </ul>
      <h4>Total: PKR ${invoice.total.toFixed(2)}</h4>
      <button class="add-btn print-invoice" data-id="${invoice.id}">Print Invoice</button>
    `;
    preview.style.display = 'block';
  }

  // --- Print Invoice ---
  async function printInvoice(invoice) {
    const { jsPDF } = window.jspdf;
    const printableContent = document.getElementById('printable-invoice-content');

    // 1. Populate the template
    printableContent.innerHTML = `
        <style>
            body { font-family: 'Poppins', sans-serif; }
            h1 { font-size: 24px; color: #333; text-align: center; }
            p { font-size: 12px; margin: 2px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 12px; }
            th { background-color: #f2f2f2; }
            .total { font-weight: bold; font-size: 14px; margin-top: 20px; text-align: right; }
        </style>
        <h1>Ali Mobile Khaplu</h1>
        <p><strong>Invoice ID:</strong> ${invoice.id}</p>
        <p><strong>Date:</strong> ${invoice.date}</p>
        <p><strong>Due Date:</strong> ${invoice.dueDate}</p>
        <hr>
        <h2>Customer Details</h2>
        <p><strong>Name:</strong> ${invoice.customer.name}</p>
        <p><strong>Contact:</strong> ${invoice.customer.contact}</p>
        <hr>
        <h2>Items</h2>
        <table>
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
                ${invoice.products.map(p => `
                    <tr>
                        <td>${p.name}</td>
                        <td>${p.quantity}</td>
                        <td>PKR ${p.price.toFixed(2)}</td>
                        <td>PKR ${(p.price * p.quantity).toFixed(2)}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <p class="total">Grand Total: PKR ${invoice.total.toFixed(2)}</p>
    `;

    // 2. Use html2canvas to render the element
    const canvas = await html2canvas(document.getElementById('printable-invoice'), { scale: 2 });

    // 3. Use jsPDF to create and save the PDF
    const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const imgData = canvas.toDataURL('image/png');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`invoice-${invoice.id}.pdf`);
    showToast('Invoice downloaded as PDF!');
  }

  // --- Event Delegation for Edit/Delete/Mark Paid ---
  document.getElementById('views-container').addEventListener('click', async (e) => {
    let target = e.target.closest('.action-btn');
    if(!target) {
        target = e.target.closest('.add-btn');
    }
    if (!target) return;

    const id = parseInt(target.dataset.id);

    if (target.classList.contains('view-invoice')) {
        const invoice = state.invoices.find(inv => inv.id === id);
        if(invoice) {
            renderInvoicePreview(invoice);
        }
    } else if (target.classList.contains('print-invoice')) {
        const invoice = state.invoices.find(inv => inv.id === id);
        if(invoice) {
            printInvoice(invoice);
        }
    } else if (target.classList.contains('delete-invoice')) {
        if (confirm('Are you sure you want to delete this invoice?')) {
            await deleteFromDB('invoices', id);
            await loadState();
            renderInvoices();
            updateDashboard();
            showToast('Invoice deleted successfully!');
        }
    } else if (target.classList.contains('edit-product')) {
      const product = state.products.find(p => p.id === id);
      document.getElementById('product-name').value = product.name;
      document.getElementById('product-price').value = product.price;
      document.getElementById('product-quantity').value = product.quantity;
      state.editingId = id;
      openModal(productModal);
    } else if (target.classList.contains('delete-product')) {
      if (confirm('Are you sure you want to delete this product?')) {
        await deleteFromDB('products', id);
        await loadState();
        renderProducts();
        updateDashboard();
        showToast('Product deleted successfully!');
      }
    } else if (target.classList.contains('edit-customer')) {
      const customer = state.customers.find(c => c.id === id);
      document.getElementById('customer-name').value = customer.name;
      document.getElementById('customer-contact').value = customer.contact;
      state.editingId = id;
      openModal(customerModal);
    } else if (target.classList.contains('delete-customer')) {
      if (confirm('Are you sure you want to delete this customer?')) {
        await deleteFromDB('customers', id);
        await loadState();
        renderCustomers();
        updateDashboard();
        showToast('Customer deleted successfully!');
      }
    } else if (target.classList.contains('edit-expense')) {
      const expense = state.expenses.find(ex => ex.id === id);
      document.getElementById('expense-date').value = expense.date;
      document.getElementById('expense-amount').value = expense.amount;
      document.getElementById('expense-category').value = expense.category;
      state.editingId = id;
      openModal(expenseModal);
    } else if (target.classList.contains('delete-expense')) {
      if (confirm('Are you sure you want to delete this expense?')) {
        await deleteFromDB('expenses', id);
        await loadState();
        renderExpenses();
        updateDashboard();
        showToast('Expense deleted successfully!');
      }
    }
  });

  document.getElementById('views-container').addEventListener('change', async (e) => {
      if (e.target.classList.contains('invoice-status-select')) {
          const id = parseInt(e.target.dataset.id);
          const newStatus = e.target.value;
          const invoice = state.invoices.find(inv => inv.id === id);
          if (invoice) {
              invoice.status = newStatus;
              await addToDB('invoices', invoice);
              await loadState();
              renderInvoices();
              showToast(`Invoice #${id} status updated to ${newStatus}.`);
          }
      }
  });

  // --- Dashboard ---
  function formatNumber(num) {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toFixed(2);
  }

  function updateDashboard() {
    const totalSales = state.invoices.reduce((sum, inv) => sum + inv.total, 0);
    const inventoryCount = state.products.reduce((sum, p) => sum + p.quantity, 0);
    const customerCount = state.customers.length;
    const totalExpenses = state.expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const profitLoss = totalSales - totalExpenses;

    document.getElementById('total-sales').textContent = `PKR ${formatNumber(totalSales)}`;
    document.getElementById('inventory-count').textContent = inventoryCount;
    document.getElementById('customer-count').textContent = customerCount;
    document.getElementById('profit-loss').textContent = `PKR ${formatNumber(profitLoss)}`;

    // Update chart
    createSalesChart(state.invoices, state.expenses);
  }

  // --- Reports & Backup ---
  window.exportToCSV = function(type) {
    let data, headers;
    switch (type) {
      case 'sales':
        headers = ['Invoice ID', 'Customer', 'Date', 'Due Date', 'Status', 'Total'];
        data = state.invoices.map(inv => [inv.id, inv.customer.name, inv.date, inv.dueDate, inv.status, inv.total]);
        break;
      case 'inventory':
        headers = ['ID', 'Name', 'Price', 'Quantity'];
        data = state.products.map(p => [p.id, p.name, p.price, p.quantity]);
        break;
      case 'expenses':
        headers = ['ID', 'Date', 'Amount', 'Category'];
        data = state.expenses.map(e => [e.id, e.date, e.amount, e.category]);
        break;
    }

    const csvContent = [headers.join(','), ...data.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${type}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  window.exportAllData = function() {
    const jsonContent = JSON.stringify(state, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'ali_mobile_billing_backup.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  window.importAllData = function() {
    const fileInput = document.getElementById('import-file');
    const file = fileInput.files[0];
    if (!file) {
      showToast('Please select a backup file to import.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async function(event) {
      try {
        const importedState = JSON.parse(event.target.result);
        for(const storeName of STORES) {
            await clearDB(storeName);
            if(importedState[storeName]) {
                for(const item of importedState[storeName]) {
                    await addToDB(storeName, item);
                }
            }
        }
        await loadState();
        renderAll();
        updateDashboard();
        showToast('Data imported successfully!');
      } catch (error) {
        showToast('Error importing data. Please check the file format.');
        console.error(error);
      }
    };
    reader.readAsText(file);
  }

  // --- Toast Notification ---
  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  // --- Data Loading and Seeding ---
  async function loadState() {
    state.products = await getFromDB('products');
    state.customers = await getFromDB('customers');
    state.expenses = await getFromDB('expenses');
    state.invoices = await getFromDB('invoices');
  }
  
  async function seedInitialData() {
      try {
        const response = await fetch('dummy_data.json');
        const data = await response.json();

        for(const storeName of STORES) {
            if (data[storeName]) {
                for(const item of data[storeName]) {
                    await addToDB(storeName, item);
                }
            }
        }
        await loadState();
        renderAll();
        updateDashboard();
        showToast('Dummy data loaded!');
      } catch (error) {
          console.error("Could not load dummy data", error);
      }
  }

  function renderAll() {
    renderProducts();
    renderCustomers();
    renderExpenses();
    renderInvoices();
  }

  // --- Initial Load ---
  async function init() {
    await openDB();
    await loadState();

    if (state.products.length === 0 && state.customers.length === 0) {
       await seedInitialData();
    }
    
    renderAll();
    showView('dashboard');
    updateDashboard();
  }

  init();
});