var app = {}
var client = {}
var toast = {};
var state = {};

var navPages = [constants.NAV_PAGE_HOME,constants.NAV_PAGE_STATS,constants.NAV_PAGE_SETTINGS,constants.NAV_PAGE_BUDGET]

client.init = function()
{
	document.addEventListener("click", function(e) {
	  const sheet = document.getElementById("bottomSheet");
	  if (sheet.classList.contains("open") && !sheet.contains(e.target) && !e.target.classList.contains("floatingButton")) {
	    sheet.classList.remove("open");
	  }
	});
	client.showPage(constants.NAV_PAGE_HOME, {year: new Date().getFullYear(), month:new Date().getMonth()});
}

client.showPage = function(pageId, data)
{
	console.log("showPage called for " + pageId)
	document.querySelectorAll("div.page").forEach(page => {
	    page.style.display = "none";
	});

	const activePage = document.getElementById(pageId);
  	if (activePage) {
    	activePage.style.display = "block";
  	}
  	app.loadPage(pageId, data);
}
app.loadPage = function(pageId, data)
{
	console.log("page id is getting loaded");
	if(pageId === constants.NAV_PAGE_HOME)
	{
		app.loadHomePage(data);
	}
}

client.formatDate = function (date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

client.formatMonthYear = function(month, year) {
  const date = new Date(year, month); // month is 0-based in JS

  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric"
  }).format(date);
}

app.grouped = function (transactions) {
  const map = {};

  for (const tx of transactions) {
    const d = new Date(tx.date);

    const dateKey = d.toDateString();

    if (!map[dateKey]) {
      map[dateKey] = {
        date: client.formatDate(d),
        incomeTotal: 0,
        expenseTotal: 0,
        transactions: []
      };
    }

    const group = map[dateKey];

    group.transactions.push({
      category: tx.category,
      description: tx.description,
      account: tx.account,
      amount: tx.amount,
      id: tx.id,
      date: tx.date // keep for sorting
    });

    const amount = Number(tx.amount);

    if (tx.type === "income") {
      group.incomeTotal += amount;
    } else {
      group.expenseTotal += amount;
    }
  }

  Object.values(map).forEach(group => {
    group.transactions.sort((a, b) => b.date - a.date);
  });

  return Object.values(map);
};

app.loadHomePageData = async function(data)
{
	var transactions = await db.getTransactionsByMonth(data.year, data.month);
	return app.grouped(transactions);
}

client.monthChanged = function (iter) {
  let month = state.currMonth;
  let year = state.currYear;

  month += iter;

  // handle year rollover
  if (month > 12) {
    month = 1;
    year += 1;
  }

  if (month < 1) {
    month = 12;
    year -= 1;
  }

  // state.currMonth = month;
  // state.currYear = year;

  console.log("New state:", month, year);

  app.loadHomePage({year: year, month: month});
};

app.loadHomePage = async function(data)
{
	state.currMonth = data.month;
	state.currYear = data.year;

	var currMonthYear = client.formatMonthYear(data.month, data.year);
	document.getElementById("currMonthYear").innerHTML = currMonthYear;

	var homePageData = await app.loadHomePageData(data);
	document.getElementById("expenseList").replaceChildren()
	for(let i=0;i<homePageData.length;i++)
	{
		var group = client.createExpenseItemGroup(homePageData[i]);
		document.getElementById("expenseList").appendChild(group);
	}
	//calc and show total values - summary
	var incomeSummary = 0;
	var expenseSummary = 0;
	for(let i=0;i<data.length;i++)
	{
		incomeSummary += data.incomeTotal;
		expenseSummary += data.expenseSummary;
	}
	document.querySelector("span.incomeSummaryValue").innerHTML = "+" + incomeSummary
	document.querySelector("span.expenseSummaryValue").innerHTML = "-" + expenseSummary
	document.querySelector("span.totalSummaryValue").innerHTML = incomeSummary - expenseSummary

	

}

client.createExpenseItemGroup = function (data) {
  const group = document.createElement("div");
  group.className = "expenseItemGroup";

  // Header
  const header = document.createElement("div");
  header.className = "expenseItemGroupHeader";

  const date = document.createElement("span");
  date.className = "expenseGroupDate expenseItemGroupHeaderContents";
  date.textContent = data.date;

  const income = document.createElement("span");
  income.className = "expenseGroupIncome expenseItemGroupHeaderContents";
  income.textContent = data.incomeTotal;

  const expense = document.createElement("span");
  expense.className = "expenseGroupExpense expenseItemGroupHeaderContents";
  expense.textContent = data.expenseTotal;

  header.appendChild(date);
  header.appendChild(income);
  header.appendChild(expense);

  // Content container
  const content = document.createElement("div");
  content.className = "expenseItemGroupContents";

  // Add items
  data.transactions.forEach(item => {
    content.appendChild(client.createExpenseItemContent(item));
  });

  // Build group
  group.appendChild(header);
  group.appendChild(content);

  return group;
}

client.getToday = function()
{
	return new Date().toISOString().split("T")[0];
}

client.toggleBottomSheet = function (isNew = false, data = {}) {
  const sheet = document.getElementById("bottomSheet");
  var isOpen = !sheet.classList.contains("open");
  if(isNew)
  {
  	delete state.selectedTransaction;
  	document.getElementById("transactionDate").value = client.getToday();
  }
  else
  {
  	if(isOpen)
  	{
  		document.querySelector("button.transactionDeleteButton").style.display = "block";
  		client.loadTransactionDataInForm(data);	
  	}
  }
  sheet.classList.toggle("open");

};

app.getTransaction = function(dataId)
{
	return db.getTransactionById(dataId).then(function(data){
		console.log(data);
		return data;
	})
}

client.createExpenseItemContent = function(data)
{

	  const wrapper = document.createElement("div");
	  wrapper.className = "expenseItemContent";
	  wrapper.setAttribute("data-id", data.id)
	  wrapper.addEventListener("click", function(e)
	  {
	  	e.stopPropagation();
	  	var ele = e.target.closest(".expenseItemContent");

	  	app.getTransaction(ele.getAttribute("data-id")).then(function(data)
	  	{
	  		state.selectedTransaction = data;
	  		client.toggleBottomSheet(false, data);	
	  	})

	  	
	  })

	  const top = document.createElement("div");
	  top.className="contentsParent"

	  const category = document.createElement("span");
	  category.className = "expenseItemContentCategory";
	  category.textContent = data.category;

	  const description = document.createElement("span");
	  description.className = "expenseItemContentDescription";
	  description.textContent = data.description;

	  const account = document.createElement("span");
	  account.className = "expenseItemContentAccount";
	  account.textContent = data.account;

	  const value = document.createElement("span");
	  value.className = "expenseItemContentValue";
	  value.textContent = data.amount;

	  // build structure
	  top.appendChild(category);
	  top.appendChild(description);
	  top.appendChild(account);

	  wrapper.appendChild(top);
	  wrapper.appendChild(value);

	  return wrapper;
}

client.getTransactionData = function()
{
	  const formEl = document.getElementById("transactionForm");
	const type = formEl.querySelector('input[name="transactionType"]:checked')?.value;

	  const date = formEl.querySelector('input[name="date"]').value;
	  const amount = formEl.querySelector('input[name="amount"]').value;
	  const account = formEl.querySelector('input[name="account"]').value;
	  const category = formEl.querySelector('input[name="category"]').value;
	  const description = formEl.querySelector('input[name="description"]').value;

	  return {
	    id: crypto.randomUUID(),
	    date: new Date(date).getTime(),
	    type: type,
	    account: account.trim(),
	    category: category.trim(),
	    description: description.trim(),
	    amount: Number(amount)
	  };
}

client.setTransactionType = function(type) {
  document.querySelector(
    `input[name="transactionType"][value="${type}"]`
  ).checked = true;
}

client.getDateForInput = function(date)
{
	var date = new Date(date);
	var formatted = date.toISOString().split("T")[0];
	return formatted;
}


client.loadTransactionDataInForm = function(data)
{
	const formEl = document.getElementById("transactionForm");

	client.setTransactionType(data.type);

	formEl.querySelector('input[name="date"]').value = client.getDateForInput(new Date(data.date));
	formEl.querySelector('input[name="amount"]').value = data.amount;
	formEl.querySelector('input[name="account"]').value = data.account;
	formEl.querySelector('input[name="category"]').value = data.category;
	formEl.querySelector('input[name="description"]').value = data.description;

	document.querySelector(".addAnotherButton").style.display = "none";

}

client.resetTransactionPage = function()
{
	const formEl = document.getElementById("transactionForm");

	formEl.querySelector('input[name="date"]').value = client.getToday();
	formEl.querySelector('input[name="amount"]').value = 0;
	formEl.querySelector('input[name="account"]').value = "";
	formEl.querySelector('input[name="category"]').value = "";
	formEl.querySelector('input[name="description"]').value = "";


}

toast.showInfo = function(info){
	console.log(info)
}

toast.showError = function(error){
	console.log(error)
}

client.validateTransaction = function(data)
{
	if(!data.date)
	{
		toast.showError("invalid date");
		return false;
	}
	if(!data.amount || isNaN(data.amount))
	{
		toast.showError("invalid amount");
		return false;
	}
	if(!data.account && !data.category)
	{
		toast.showError("Category or Account is mandatory");
		return false;
	}
	return true;
}

client.closeBottomSheet = function()
{
	client.toggleBottomSheet();
	client.showPage(constants.NAV_PAGE_HOME, {year: new Date().getFullYear(), month:new Date().getMonth()});

	delete state.selectedTransaction;
}

client.saveTransaction = function(addAnother)
{
	var isEdit = !state.selectedTransaction

	var transaction = client.getTransactionData();
	var isValid = client.validateTransaction(transaction);
	if(!isValid)
	{
		return;
	}
	if(isEdit)
	{
		transaction.id = state.selectedTransaction.id;
		db.editTransaction(transaction).then(function(data)
		{
			console.log(data);
			client.closeBottomSheet();
		})
	}
	else{
		db.addTransaction(transaction).then(function(data)
		{
			console.log(data);

			if(!addAnother)
			{
				client.closeBottomSheet();
			}
			else
			{
				client.resetTransactionPage();
			}
		})
	}
	
	

}

app.deleteTransaction = function(id)
{
	return db.deleteTransaction(id).then(function(data)
	{
		return data;
	})
}

client.deleteTransaction = function()
{
	if(state.selectedTransaction)
	{
		app.deleteTransaction(state.selectedTransaction.id).then(function(data){
			client.closeBottomSheet();
		});
	}
}