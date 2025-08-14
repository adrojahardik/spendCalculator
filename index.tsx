/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, {useState, useMemo, useEffect} from 'react';
import ReactDOM from 'react-dom/client';

interface Expense {
  id: number;
  description: string;
  amount: number;
  date: string;
}

// Helper to get today's date in YYYY-MM-DD format
const getTodayString = () => new Date().toISOString().slice(0, 10);

function App() {
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const savedExpenses = localStorage.getItem('expenses');
      return savedExpenses ? JSON.parse(savedExpenses) : [];
    } catch (error) {
      console.error("Failed to parse expenses from localStorage", error);
      return [];
    }
  });

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayString());
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      const isAfterStartDate = !startDateFilter || expense.date >= startDateFilter;
      const isBeforeEndDate = !endDateFilter || expense.date <= endDateFilter;
      return isAfterStartDate && isBeforeEndDate;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, startDateFilter, endDateFilter]);

  const total = useMemo(() => {
    return filteredExpenses.reduce((acc, expense) => acc + expense.amount, 0);
  }, [filteredExpenses]);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (description.trim() && !isNaN(numAmount) && numAmount > 0 && date) {
      const newExpense: Expense = {
        id: Date.now(),
        description: description.trim(),
        amount: numAmount,
        date: date,
      };
      setExpenses([...expenses, newExpense]);
      setDescription('');
      setAmount('');
      setDate(getTodayString());
    }
  };

  const handleDeleteExpense = (id: number) => {
    setExpenses(expenses.filter(expense => expense.id !== id));
  };
  
  const handleClearFilters = () => {
    setStartDateFilter('');
    setEndDateFilter('');
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Remove all non-digit characters
    const digits = value.replace(/\D/g, '');

    // If no digits, set amount to empty string (for clearing the input)
    if (digits === '') {
      setAmount('');
      return;
    }

    // Treat the digits as cents and format to a string with two decimal places
    const numAmount = parseInt(digits, 10);
    const formattedAmount = (numAmount / 100).toFixed(2);
    
    setAmount(formattedAmount);
  };

  const formatCurrency = (value: number) => {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  }

  const formatDate = (dateString: string) => {
    // The date from input type="date" is a string like 'YYYY-MM-DD'.
    // new Date() can interpret this as UTC midnight, causing off-by-one day errors in some timezones.
    // Parsing it this way treats it as local time.
    const date = new Date(dateString.replace(/-/g, '\/'));
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
  }

  return (
    <div className="app-container">
      <div className="total-container">
        <h1>{startDateFilter || endDateFilter ? 'Filtered Total' : 'Total Spend'}</h1>
        <p className="total-display">{formatCurrency(total)}</p>
      </div>

      <section className="form-container">
        <h2>Add New Expense</h2>
        <form className="expense-form" onSubmit={handleAddExpense}>
          <div className="form-inputs">
              <input
                className="description-input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Expense description"
                aria-label="Expense description"
                required
              />
              <input
                className="date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Expense date"
                required
              />
              <input
                className="amount-input"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={handleAmountChange}
                placeholder="0.00"
                aria-label="Amount"
                required
              />
          </div>
          <button type="submit">Add Expense</button>
        </form>
      </section>

      {expenses.length > 0 && (
         <section className="list-container">
            <h2>Expense History</h2>
            <div className="filter-container-outer">
            <div className="filter-container">
              <div className="filter-group">
                <label htmlFor="start-date-filter">From</label>
                <input
                  className="filter-dates-box"
                  id="start-date-filter"
                  type="date"
                  value={startDateFilter}
                  onChange={(e) => setStartDateFilter(e.target.value)}
                  aria-label="Filter by start date"
                />
              </div>
              <div className="filter-group">
                <label htmlFor="end-date-filter">To</label>
                <input
                  className="filter-dates-box"
                  id="end-date-filter"
                  type="date"
                  value={endDateFilter}
                  onChange={(e) => setEndDateFilter(e.target.value)}
                  aria-label="Filter by end date"
                />
              </div>
              
            </div>
            <div className="filter-container">
                <button onClick={handleClearFilters} className="clear-filter-btn" aria-label="Clear date filters">Clear</button>
            </div>
            </div>
            {filteredExpenses.length > 0 ? (
              <ul className="expense-list">
                {filteredExpenses.map((expense) => (
                  <li key={expense.id} className="expense-item">
                    <div className="expense-details">
                      <span className="expense-description">{expense.description}</span>
                      <span className="expense-date">{formatDate(expense.date)}</span>
                    </div>
                    <div className="expense-info">
                      <span className="amount">{formatCurrency(expense.amount)}</span>
                      <button 
                        className="delete-btn" 
                        onClick={() => handleDeleteExpense(expense.id)}
                        aria-label={`Delete ${expense.description}`}
                      >
                        &times;
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
                <p className="no-expenses-message">No expenses for the selected period.</p>
            )}
         </section>
      )}
    </div>
  );
}

const container = document.getElementById('root');
if (container) {
  const root = ReactDOM.createRoot(container);
  root.render(<App />);
}
