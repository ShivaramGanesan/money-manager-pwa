var app = {}
var client = {}
var toast = {};
var state = {};

state.accounts = []
state.categories = []

state.stats = {};

state.stats.groupBy="category";
state.stats.type="expense";

client.pieChart = null;
client.barChart = null;

const chartColors = [
		"#d286e0",
		"#d7b961",
		"#d6625a",
        "#94ee97",
        "#7ab3e2",
        "#e9b870"
    ];

// const pieCanvas = document.getElementById("pieChart");
// const barCanvas = document.getElementById("barChart");
// const statsList = document.getElementById("statsList");

var navPages = [constants.NAV_PAGE_HOME,constants.NAV_PAGE_STATS,constants.NAV_PAGE_SETTINGS,constants.NAV_PAGE_BUDGET]




let polling = false;

async function poll() {
    if (polling) return;

    polling = true;
    try {
        const data = await client.syncData('background');
    } finally {
        polling = false;
    }
}

// setInterval(poll, 2000);


client.init = function()
{

	client.loadTheme();
	document.querySelectorAll('input[name="transactionType"]').forEach(radio => {
		radio.addEventListener("change", function () {
			client.onTransactionTypeChange(this.value);
		});
	});

	document.querySelectorAll('input[name="alertType"]').forEach(radio => {
		radio.addEventListener("change", function () {
			client.onAlertTransactionTypeChange(this.value);
		});
	});

	document.querySelectorAll('input[name="budgetType"]').forEach(radio => {
		radio.addEventListener("change", function () {
			client.onBudgetTransactionTypeChange(this.value);
		});
	});

	
	

	document.addEventListener("click", function(e) {
	  const sheet = document.getElementById("bottomSheet");
	  if (sheet.classList.contains("open") && !sheet.contains(e.target) && !e.target.classList.contains("floatingButton")) {
	    sheet.classList.remove("open");
	  }
	});
	client.showPage(constants.NAV_PAGE_HOME, {year: new Date().getFullYear(), month:new Date().getMonth()});


	document.querySelectorAll("#groupBy .tile").forEach(btn=>{

		btn.onclick=()=>{

			document.querySelectorAll("#groupBy .tile")
				.forEach(x=>x.classList.remove("active"));

			btn.classList.add("active");

			groupBy=btn.dataset.value;
			state.stats.groupBy = groupBy;

			client.render({month: state.currMonth, year: state.currYear});

		};

	});

	document.querySelectorAll("#type .tile").forEach(btn=>{

		btn.onclick=()=>{

			document.querySelectorAll("#type .tile")
				.forEach(x=>x.classList.remove("active"));

			btn.classList.add("active");

			type=btn.dataset.value;
			state.stats.type = type;

			client.render({month: state.currMonth, year: state.currYear});

		};

	});
}

client.onTransactionTypeChange = function(type)
{
	if(type =="income")
	{
		client.initCategoriesDropdown("Income");
	}
	else
	{
		client.initCategoriesDropdown("Expense");
	}
	
}

client.addExpenseButtonClicked = function()
{
	client.toggleBottomSheet(true);
}

client.preInitShowPage = function(pageId)
{
	document.getElementById('settings').style.display = 'none';
	const children = document.querySelector(".settingsPageDetails").children;

	for (const child of children) {
		child.style.display = "none";
	}

	client.setActiveTab(pageId);
	// document.getElementById(settingsId).style.display = "flex";
}

client.setActiveTab = function(pageId)
{
	document.querySelectorAll("#bottomNav .activeTab").forEach(el => {
		el.classList.remove("activeTab");
	});

	document.getElementById("tab_"+pageId).classList.add("activeTab");
}

client.showPage = function(pageId, data)
{
	client.preInitShowPage(pageId);
	document.querySelectorAll("div.page").forEach(page => {
	    page.style.display = "none";
	});

	const activePage = document.getElementById(pageId);
  	if (activePage) {
    	activePage.style.display = "flex";
  	}
  	app.loadPage(pageId, data);
}
app.loadPage = function(pageId, data)
{
	if(pageId === constants.NAV_PAGE_HOME)
	{
		app.loadHomePage(data);
	}
	else if(pageId === constants.NAV_PAGE_SETTINGS)
	{
		app.loadSettingsPage(data);
	}
	else if(pageId === constants.NAV_PAGE_STATS)
	{
		app.loadStatsPage(data);
	}
	else if(pageId === constants.NAV_PAGE_BUDGET)
	{
		app.loadBudgetPage(data);
	}
}

app.loadBudgetPage = function()
{
	Promise.all([db.getBudgets(), db.getTransactionsByMonth(new Date().getFullYear(), new Date().getMonth())])
	.then(function(data)
	{
		state.budgets = data[0];
		client.renderBudgetsList(state.budgets, app.grouped(data[1]));
	})
}

app.loadSettingsPage = function(data)
{
	const children = document.querySelector(".settingsPageDetails").children;

	for (const child of children) {
		child.style.display = "none";
	}
	document.getElementById("settings").style.display = "flex";
	
	// Promise.all([db.getSetting("syncServer"), db.getSetting("deviceId")]).then(function(data)
	// {
	// 	document.getElementById("syncServerInput").value = data[0];
	// 	document.getElementById("deviceId").value = data[1];
		
	// })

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
      date: tx.date,
      addedtime: tx.addedtime,
      type: tx.type
    });

    const amount = Number(tx.amount);

    if (tx.type === "income") {
      group.incomeTotal += amount;
    } else {
      group.expenseTotal += amount;
    }
  }

  // Sort transactions inside each group
  Object.values(map).forEach(group => {
    group.transactions.sort(
      (a, b) => new Date(b.addedtime) - new Date(a.addedtime)
    );
  });

  // Sort groups by date descending
  return Object.entries(map)
    .sort((a, b) => new Date(b[0]) - new Date(a[0]))
    .map(([, group]) => group);
};

// app.grouped = function (transactions) {
//   const map = {};

//   for (const tx of transactions) {
//     const d = new Date(tx.date);

//     const dateKey = d.toDateString();

//     if (!map[dateKey]) {
//       map[dateKey] = {
//         date: client.formatDate(d),
//         incomeTotal: 0,
//         expenseTotal: 0,
//         transactions: []
//       };
//     }

//     const group = map[dateKey];

//     group.transactions.push({
//       category: tx.category,
//       description: tx.description,
//       account: tx.account,
//       amount: tx.amount,
//       id: tx.id,
//       date: tx.date // keep for sorting
//     });

//     const amount = Number(tx.amount);

//     if (tx.type === "income") {
//       group.incomeTotal += amount;
//     } else {
//       group.expenseTotal += amount;
//     }
//   }

//   Object.values(map).forEach(group => {
//     group.transactions.sort((a, b) => b.date - a.date);
//   });

//   return Object.values(map);
// };

app.loadHomePageData = async function(data)
{

	// var transactions = await db.getTransactionsByMonth(data.year, data.month);
	return Promise.all([db.getAccounts(), db.getCategories(), db.getTransactionsByMonth(data.year, data.month)])
	.then(function(data){
		state.accounts = data[0];
		state.categories = data[1];
		return app.grouped(data[2]);
	})
	
}

client.monthChanged = function (iter, pageId = "home") {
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

  state.currMonth = month;
  state.currYear = year;

  if(pageId == "home")
  {
	app.loadHomePage({year: year, month: month});
  }
  else if(pageId == "stats")
  {
	app.loadStatsPage({year: year, month: month})
  }
  
};

app.loadHomePage = async function(data)
{
	if(!data)
	{
		data = {}
	}
	if(state.currMonth){
		data.month = state.currMonth;
	}
	if(state.currYear){
		data.year = state.currYear;
	}

	state.currMonth = data.month;
	state.currYear = data.year;

	var currMonthYear = client.formatMonthYear(data.month, data.year);
	document.querySelectorAll(".currMonthYear").forEach(element => {
		element.innerHTML = currMonthYear;
	});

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
	for(let i=0;i<homePageData.length;i++)
	{
		incomeSummary += homePageData[i].incomeTotal;
		expenseSummary += homePageData[i].expenseTotal;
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

  const incomeExpenseValues = document.createElement("div");
  incomeExpenseValues.className = "amountValuesHeader"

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
  incomeExpenseValues.appendChild(income);
  incomeExpenseValues.appendChild(expense);
  header.append(incomeExpenseValues);
//   header.appendChild(income);
//   header.appendChild(expense);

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

client.initAccountsDropdown = function(id="accountSelect")
{
	var select = document.getElementById(id);

	select.innerHTML = '<option value="">Select an account</option>';

	state.accounts.forEach(account => {
		const option = document.createElement("option");
		option.value = account.id;
		option.textContent = account.name;
		select.appendChild(option);
	});
}
client.initCategoriesDropdown = function(type, id="categorySelect")
{
	var select = document.getElementById(id);

	select.innerHTML = '<option value="">Select an category</option>';

	client.getCategoriesByType(type).forEach(category => {
		const option = document.createElement("option");
		option.value = category.id;
		option.textContent = category.name;
		select.appendChild(option);
	});
}

client.initCategoriesDropdownBudget = function(type, id="categorySelect")
{
	var select = document.getElementById(id);

	select.innerHTML = '<option value="">Select an category</option>';

	client.getCategoriesByType(type).forEach(category => {
		const option = document.createElement("option");
		option.value = category.id;
		option.textContent = category.name;
		select.appendChild(option);
	});
}

client.initAccountsDropdownBudget = function(id="accountSelect")
{
	var select = document.getElementById(id);

	select.innerHTML = '<option value="">Select an account</option>';

	state.accounts.forEach(account => {
		const option = document.createElement("option");
		option.value = account.id;
		option.textContent = account.name;
		select.appendChild(option);
	});
}

client.getCategoriesByType = function(type) {
    return state.categories.filter(category => category.type === type);
}

client.toggleBottomSheet = function (isNew = false, data = {}) {
  const sheet = document.getElementById("bottomSheet");
  var isOpen = !sheet.classList.contains("open");
  client.initAccountsDropdown();
  client.initCategoriesDropdown("Expense");
  if(isNew)
  {
  	delete state.selectedTransaction;
  	client.resetTransactionPage();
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
	  category.textContent = client.getItemById(state.categories, data.category)?.name;

	  const description = document.createElement("span");
	  description.className = "expenseItemContentDescription";
	  description.textContent = data.description;

	  const account = document.createElement("span");
	  account.className = "expenseItemContentAccount";
	  account.textContent = client.getItemById(state.accounts, data.account)?.name;

	  const value = document.createElement("span");
	  value.className = "expenseItemContentValue";
	  if(data.type === "expense")
	  {
		value.classList.add("expenseItem")
	  }
	  else{
		value.classList.add("incomeItem")
	  }
	  value.textContent = data.amount;

	  // build structure
	  top.appendChild(category);
	  const group2 = document.createElement("div");
	  group2.className = "account-note";
	  group2.appendChild(description);
	  group2.appendChild(account);
	  top.appendChild(group2);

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
	  const account = formEl.querySelector('#accountSelect').value;
	  const category = formEl.querySelector('#categorySelect').value;
	  const description = formEl.querySelector('input[name="description"]').value;

	  const id = Date.now().toString(36) + Math.random().toString(36).substring(2, 10);

	  return {
	    id: id,
	    date: new Date(date).getTime(),
	    type: type,
	    account: account.trim(),
	    category: category.trim(),
	    description: description.trim(),
	    amount: Number(amount)
	  };
}

client.setTransactionType = function(type) {
	if(type)
	{
		document.querySelector(
		`input[name="transactionType"][value="${type}"]`
	).checked = true;
	}
  
}

client.getDateForInput = function(date)
{
	var date = new Date(date);
	var formatted = date.toISOString().split("T")[0];
	return formatted;
}


client.loadTransactionDataInForm = function(data)
{
	if(!data || Object.keys(data).length <=0 )
	{
		return;
	}
	const formEl = document.getElementById("transactionForm");

	client.setTransactionType(data.type);

	formEl.querySelector('input[name="date"]').value = client.getDateForInput(new Date(data.date));
	formEl.querySelector('input[name="amount"]').value = data.amount;
	formEl.querySelector('#accountSelect').value = data.account;
	formEl.querySelector('#categorySelect').value = data.category;
	formEl.querySelector('input[name="description"]').value = data.description;

	document.querySelector(".addAnotherButton").style.display = "none";

}

client.getItemById = function(list, id) {
    return list.find(l => l.id === id);
}

client.resetTransactionPage = function()
{
	const formEl = document.getElementById("transactionForm");

	formEl.querySelector('input[name="date"]').value = client.getToday();
	formEl.querySelector('input[name="amount"]').value = "";
	formEl.querySelector('#accountSelect').value = "";
	formEl.querySelector('#categorySelect').value = "";
	formEl.querySelector('input[name="description"]').value = "";


}

toast.showInfo = function(info){
	
}

toast.showError = function(error){
	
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

	document.querySelector(".transactionDeleteButton").style.display = 'none';

	delete state.selectedTransaction;
}

app.getUUID = function()
{
	return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

app.getEventId = function()
{
  // return Date.now().toString(36) + "-" + Math.random().toString(36).substr(2, 9);
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

client.saveSettings = async function()
{
	var serverInput = document.getElementById("syncServerInput").value;
	var deviceId = document.getElementById("deviceId").value;

	await db.setSetting("syncServer", serverInput);
	await db.setSetting("deviceId", deviceId);

	client.showDialog({
		title: "settings", type: "info", "message": "settings saved successfully"
	})

}

app.addEvent = function(data)
{
	const syncEvent = {
        "id": app.getEventId(),
        "type": data.type,
        "action": data.action,
        "transaction": data.data,
		"time": Date.now()
    };
    db.addSyncEvent(syncEvent).then(function()
	{
		client.syncData('background');	
	});
	
}

client.saveTransaction = function(addAnother)
{
	var isEdit = state.selectedTransaction !== undefined

	var transaction = client.getTransactionData();
	var isValid = client.validateTransaction(transaction);
	if(!isValid)
	{
		return;
	}
	if(isEdit)
	{
		transaction.id = state.selectedTransaction.id;
		app.editTransaction(transaction);
	}
	else{
		app.addTransaction(transaction, addAnother);
	}
	
	

}

app.editTransaction = function(transaction, addAnother, source="UI")
{
	return db.editTransaction(transaction).then(function(data)
		{
			

			if(source == "UI")
			{
				var eventData = {
					"type": "transaction",
					"action": "edit",
					"data": transaction,
					"data-id": transaction.id
				}
				app.addEvent(eventData)	
				client.postTransactionCRUD(eventData);
			}
			
			client.closeBottomSheet();
		})
}

app.addTransaction = function(transaction, addAnother, source="UI")
{
	transaction.addedtime = Date.now()
	return db.addTransaction(transaction).then(function(data)
		{
			

			if(source == "UI")
			{
				const eventData = {
					"type": "transaction",
					"action": "add",
					"data": transaction,
					"data-id": data.target.result
				}
				app.addEvent(eventData)	
				client.postTransactionCRUD(eventData);
			}
			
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

app.deleteTransaction = function(id, source = "UI")
{
	return db.deleteTransaction(id).then(function(data)
	{
		if(source == "UI")
		{
			app.addEvent({
				"type": "transaction",
				"action": "delete",
				"data-id": id
			})
		}
		
		delete state.selectedTransaction;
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

app.checkSyncServerHealth = async function()
{
	var serverUrl = await db.getSetting("syncServer");

	try {
		const url = new URL("/health", serverUrl).toString();
	    const response = await fetch(url, {
	      method: "GET"
	    });

		if(source == 'UI')
		{
			const text = await response.text();

			client.showDialog({
				type:"info",
				title:"Result",
				message: response.status + " :: status :: text :: " + text
			});
		}

	    if (!response.ok) {
	      return false;
	    }
	    return true;
	}
	catch (err) {
	    return false;
	}
}

app.getSyncEvents = async function()
{
	var serverUrl = await db.getSetting("syncServer");
	var deviceId = await app.getDeviceId();
	let lastSeq = await db.getSetting("lastSeq") || 0;
	
	try {
		const url = new URL("/sync/pull?deviceId="+deviceId+"&since="+lastSeq, serverUrl).toString();
	    const response = await fetch(url, {
	      method: "GET"
	    });

	    if (!response.ok) {
	      return [];
	    }

	    const data = await response.json(); // if your endpoint returns JSON

	    return data;
	}
	catch (err) {
		
	    return [];
	}
}

app.putSyncEvents = async function(eventData)
{
	var serverUrl = await db.getSetting("syncServer");
	var deviceId = await app.getDeviceId();
	
	try {
		const url = new URL("/sync/push?deviceId="+deviceId, serverUrl).toString();
	    const response = await fetch(url, {
	      method: "POST",
	      headers: {
	        "Content-Type": "application/json"
	      },
	      body: JSON.stringify({
	        deviceId: deviceId,
	        events: eventData
	      })
	    });

	    if (!response.ok) {
	      return [];
	    }


		const data = await response.json(); // if your endpoint returns JSON
		if(data.success)
		{
			await db.deleteAllEvents();
		}

	    return data;
	}
	catch (err) {
		
	    return [];
	}
}

client.syncData = async function(source = 'UI')
{

	app.checkSyncServerHealth().then( async function(data)
	{
		if(data)
		{

			var allEvents = await db.getAllEvents();
			
			var responseFromServer = await app.putSyncEvents(allEvents);
			
			var fromServer = await app.getSyncEvents()
			var eventsFromServer = fromServer.events;

			db.setSetting("lastSeq", fromServer.lastSeq);
			
			var data = await app.patchEvents(eventsFromServer);
			
			if(source == 'UI')
			{
				dlg = client.showDialog({type: "info", "title": "Sync - Completed", "message": "Events pushed: " + allEvents.length + " Events pulled : " + eventsFromServer.length})
			}

			// dlg.close();

		}
		else{
			if(source == 'UI')
			{
				var dlg = client.showDialog({type: "info", "title": "Sync", "message": "Sync server is not reachable."})
			}
		}
	});
}

app.patchEvents = function(events)
{
	for(let i=0;i<events.length;i++)
	{
		var event = events[i];
		var action = event.action;
		if(event.type == "transaction")
		{
			if(action == "add")
			{
				db.addTransaction(event.transaction);
			}
			else if(action == 'edit')
			{
				db.editTransaction(event.transaction);
			}
			else if(action == 'delete')
			{
				db.deleteTransaction(event.transaction);
			}
		}
		else if(event.type === 'category')
		{
			if(action == 'add')
			{
				db.addCategory(event.transaction)
			}
			else if(action == 'edit')
			{
				db.addCategory(event.transaction)
			}
			else if(action == 'delete')
			{
				db.deleteCategory(event.transaction)
			}
		}
		else if(event.type === 'account')
		{
			if(action == 'add')
			{
				db.addAccount(event.transaction)
			}
			else if(action == 'edit')
			{
				db.addAccount(event.transaction)
			}
			else if(action == 'delete')
			{
				db.deleteAccount(event.transaction)
			}
		}
		else if(event.type === 'budget')
		{
			if(action == 'add')
			{
				db.addBudget(event.transaction);
			}
			else if(action == 'edit')
			{
				db.addBudget(event.transaction);
			}
			else if(action == 'delete')
			{
				db.deleteBudget(event.transaction);
			}
		}
		else if(event.type === 'alert')
		{
			if(action == 'add')
			{
				db.addAlert(event.transaction);
			}
			else if(action == 'edit')
			{
				db.addAlert(event.transaction);
			}
			else if(action == 'delete')
			{
				db.deleteAlert(event.transaction);
			}
		}
	}
}

app.deleteEvent = function(id)
{
	return db.deleteEvent(id).then(function()
	{
		return true;
	})
}


client.showDialog = function (opts = {}) {

    // Create container once
    let container = document.getElementById("dialogContainer");
    if (!container) {
        container = document.createElement("div");
        container.id = "dialogContainer";
        document.body.appendChild(container);
    }

    const dialog = document.createElement("div");
    dialog.className = "dialogOverlay";

    dialog.innerHTML = `
        <div class="dialog">
            <div class="dialogTitle ${opts.type || "info"}">
                ${opts.title || ""}
            </div>

            <div class="dialogMessage">
                ${opts.message || ""}
            </div>

            <div class="dialogButtons">
                <button class="dialogOk">OK</button>
            </div>
        </div>
    `;

    container.appendChild(dialog);

    const ref = {
        close() {
            dialog.remove();

            if (!container.children.length) {
                container.remove();
            }
        },
        element: dialog
    };

    dialog.querySelector(".dialogOk").onclick = ref.close;

    return ref;
};


client.loadSettings = function(settingsId)
{
	document.getElementById('settings').style.display = 'none';
	const children = document.querySelector(".settingsPageDetails").children;

	for (const child of children) {
		child.style.display = "none";
	}
	document.getElementById(settingsId).style.display = "flex";

	if(settingsId == "syncServerSettings")
	{
		Promise.all([db.getSetting("syncServer"), app.getDeviceId()]).then(function(data)
		{
			document.getElementById("syncServerInput").value = data[0];
			document.getElementById("deviceId").value = data[1];
			
		})
	}
	else if(settingsId == "accountsSettings")
	{
		db.getAccounts().then(function(data){
			state.accounts = data;
			client.renderAccounts(data);
		})
	}
	else if(settingsId == "categoriesSettings")
	{
		db.getCategories().then(function(data){
			state.categories = data;
			client.renderCategories(data);
		})
	}
	else if(settingsId == "alertSettings")
	{
		Promise.all([db.getAlerts(), db.getBudgets()])
		.then(function(data)
		{
			state.alerts = data[0];
			client.renderAlerts(data[0]);
			state.budgets = data[1];
			client.renderBudgets(data[1]);
		})

	}
	else if(settingsId == 'generalSettings')
	{
		client.initThemeSelector();
	}
	

}

client.navBack = function()
{
	client.loadSettings("syncServerSettings");
}



app.getStats = function(transactions, { groupBy, type }) {
  const filtered = transactions.filter(t => t.type === type);

  const totalAmount = filtered.reduce((sum, t) => sum + t.amount, 0);

  const groups = {};

  for (const transaction of filtered) {
    var key = transaction[groupBy];

	if(groupBy == "category")
	{
		key = client.getItemById(state.categories, key)?.name;
	}
	else
	{
		key = client.getItemById(state.accounts, key)?.name;
	}

	if(!key)
	{
		continue;
	}
    if (!groups[key]) {
      groups[key] = {
        label: key,
        amount: 0,
        count: 0,
        transactions: []
      };
    }

    groups[key].amount += transaction.amount;
    groups[key].count++;
    groups[key].transactions.push(transaction);
  }

  return Object.values(groups)
    .map(group => ({
      ...group,
      average: group.amount / group.count,
      percentage: totalAmount
        ? Number(((group.amount / totalAmount) * 100).toFixed(2))
        : 0
    }))
    .sort((a, b) => b.amount - a.amount);
}

app.loadStatsPage = function(data)
{

	if(!data)
	{
		data = {}
	}
	if(state.currMonth){
		data.month = state.currMonth;
	}
	if(state.currYear){
		data.year = state.currYear;
	}

	state.currMonth = data.month;
	state.currYear = data.year;

	var currMonthYear = client.formatMonthYear(data.month, data.year);
	document.querySelectorAll(".currMonthYear").forEach(element => {
		element.innerHTML = currMonthYear;
	});

	client.render(data);
}

client.render = async function(data){

	// let groupBy = "category";
	// let type = "expense";
	let groupBy = state.stats.groupBy;
	let type = state.stats.type;

	var transactions = await db.getTransactionsByMonth(data.year, data.month);
    const stats = app.getStats(transactions, {groupBy: groupBy, type: type});

	document.getElementById("chartTypeSelector").addEventListener("change", function()
	{
		client.renderCharts(stats);
	})

    client.renderCharts(stats);

}

client.renderCharts = function(stats)
{
	document.querySelectorAll('.chart-card').forEach(type => {
		type.style.display = 'none';
	});
	var chartType = document.getElementById("chartTypeSelector").value;
	if(chartType == 'All')
	{
		client.renderPie(stats);
    	client.renderBar(stats);
		client.renderLine(stats);
		client.renderDoughnut(stats);
		client.renderPolarArea(stats);
		client.renderRadar(stats);
		client.renderBubble(stats);
		client.renderScatter(stats);
	}
	else if(chartType == 'Pie')
	{
		client.renderPie(stats);
	}
	else if(chartType == 'Bar')
	{
		client.renderBar(stats);
	}
	else if(chartType == 'Line')
	{
		client.renderLine(stats);
	}
	else if(chartType == 'Doughnut')
	{
		client.renderDoughnut(stats);
	}
	else if(chartType == 'Polar Area')
	{
		client.renderPolarArea(stats);
	}
	else if(chartType == 'Radar')
	{
		client.renderRadar(stats);
	}
	else if(chartType == 'Bubble')
	{
		client.renderBubble(stats);
	}
	else if(chartType == 'Scatter')
	{
		client.renderScatter(stats);
	}
	client.renderList(stats);
}

client.renderList = function(stats) {

    const statsList = document.getElementById("statsList");
    statsList.innerHTML = "";

    stats.forEach((item, index) => {

        statsList.insertAdjacentHTML("beforeend", `
            <div class="stat-row" data-index="${index}">
                <div class="percent">${item.percentage}%</div>
                <span>${item.label}</span>
                <span class="amount">${item.amount}</span>
            </div>
        `);

    });

    statsList.onclick = function(e) {

        const row = e.target.closest(".stat-row");
        if (!row) return;

        const index = row.dataset.index;
        const transactions = stats[index].transactions;


        // Show them however you want
        client.showTransactions(transactions);
    };
}

client.showTransactions = function(transactions) {

    // Remove existing popup if present
    document.getElementById("transactionsPopup")?.remove();

    let rows = "";

    transactions.forEach(t => {

        const date = new Date(t.date).toLocaleDateString("en-GB", {
			day: "2-digit",
			month: "short",
			year: "numeric"
		});
		t.account = client.getItemById(state.accounts, t.account)?.name;
		t.category = client.getItemById(state.categories, t.category)?.name;

        rows += `
            <div class="transaction-popup-row">
                <div class="transaction-popup-details">
                    <span><strong>${t.category}</strong></span>
                    <span>${t.description || "-"}</span>
					<span>${t.account}</span>
                </div>

                <span class="transaction-popup-date">
                    ${date}
                </span>

                <span class="transaction-popup-amount">
                    ${t.amount}
                </span>
            </div>
        `;
    });

    document.body.insertAdjacentHTML("beforeend", `
        <div id="transactionsPopup" class="transactions-popup-overlay">

            <div class="transactions-popup">

                <div class="transactions-popup-header">

                    <h2>Transactions</h2>

                    <button class="transactions-popup-close">&times;</button>

                </div>

                <div class="transactions-popup-body">
                    ${rows}
                </div>

            </div>

        </div>
    `);

    document.querySelector(".transactions-popup-close").onclick = () => {
        document.getElementById("transactionsPopup").remove();
    };

    document.getElementById("transactionsPopup").onclick = function(e){
        if(e.target === this){
            this.remove();
        }
    };
};

client.renderPie = function(stats){

	document.querySelector(".pie").style.display = 'block';
    const labels=stats.map(x=>x.label);
    const values=stats.map(x=>x.percentage);

    if(client.pieChart)
        client.pieChart.destroy();

	

	
    client.pieChart=new Chart(document.getElementById("pieChart"),{
        type:"pie",
        data:{
            labels,
            datasets:[{
                data:values,
				backgroundColor: chartColors.slice(0, values.length)

            }]
        },
        options:{
            plugins:{
                legend:{
                    position:"bottom"
                }
            }
        }
    });

}

client.renderBar = function(stats){

	document.querySelector(".bar").style.display = 'block';
    const labels=stats.map(x=>x.label);
    const values=stats.map(x=>x.amount);

    if(client.barChart)
        client.barChart.destroy();

    client.barChart=new Chart(document.getElementById("barChart"),{
        type:"bar",
        data:{
            labels,
            datasets:[{
                data:values,
				backgroundColor: chartColors.slice(0, values.length)
            }]
        },
        options:{
            responsive:true,
            plugins:{
                legend:{
                    display:false
                }
            }
        }
    });

}

client.toggleAccountCreationPage = function(open = true, account = null)
{
	if(open)
	{
		document.getElementById("accountName").value = "";
		document.getElementById("accountId").value = "";
		if(account)
		{
			document.getElementById("accountName").value = account.name;
			document.getElementById("accountId").value = account.id;
		}
		document.getElementById("accountModal").style.display = "flex";
		
	}
	else{
		document.getElementById("accountModal").style.display = "none";
	}
	
}



client.toast = function (message) {

    let container = document.getElementById("toastContainer");

    if (!container) {
        container = document.createElement("div");
        container.id = "toastContainer";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;

    container.appendChild(toast);

    // Trigger fade-in
    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove("show");

        setTimeout(() => {
            toast.remove();

            if (!container.children.length) {
                container.remove();
            }
        }, 250);

    }, 3000);
};

client.addAccount = function(source = "UI")
{
	var accountName = document.getElementById("accountName").value;
	var accountId = document.getElementById("accountId").value;
	var isEdit = false;
	if(accountId)
	{
		isEdit = true;
	}
	var id = accountId ? accountId : app.getUUID();
	var account = {id: id, name: accountName}
	db.addAccount(account).then(function(){
		client.toast("account added");
		client.toggleAccountCreationPage(false);
		client.loadSettings("accountsSettings");
		if(source == "UI")
		{
			var eventData = {
				"type": "account",
				"action": "add",
				"data": account,
			}
			if(isEdit)
			{
				eventData["data-id"] = account.id;
				eventData.action = "edit";
			}
			app.addEvent(eventData);
		}
		
	})
	
}


client.renderAccounts = function(accountList) {
    const container = document.getElementById("accountsList");

	container.innerHTML = "";

    container.innerHTML = accountList.map(account => `
        <div class="account-row">
            <button class="remove-btn"
                    onclick="client.onRemoveAccount('${account.id}')">
                &minus;
            </button>

            <span class="account-name">${account.name}</span>

            <button class="editButton" onclick='client.onEditAccount(${JSON.stringify(account)})'>
				Edit
			</button>
        </div>
    `).join("");
}

client.onRemoveAccount = function(id, source="UI") {
    // TODO: Implement remove logic
	db.deleteAccount(id).then(function(){
		client.toast("account deleted");
		client.loadSettings("accountsSettings")
		if(source == "UI")
		{
			app.addEvent({
				"type": "account",
				"action": "delete",
				"data": id,
			})	
		}
	})
}

client.onEditAccount = function(account) {
	client.toggleAccountCreationPage(true, account)
}

client.editAccount = function(account){
	db.addAccount(account).then(function(){
		client.toast("account edited");
		client.closeAccountPopup();
	})
}

client.closeAccountPopup = function()
{
	document.getElementById("accountName").value = "";
	document.getElementById("accountModal").style.display = "none";
}





client.addCategory = function(source = "UI")
{
	var categoryName = document.getElementById("categoryName").value;
	var categoryId = document.getElementById("categoryId").value;
	var categoryType = document.getElementById("categoryType").value;
	var isEdit = false;
	if(categoryId)
	{
		isEdit = true;
	}
	var id = categoryId ? categoryId : app.getUUID();
	var category = {id: id, name: categoryName, type: categoryType};
	db.addCategory(category).then(function(){
		client.toast("category added");
		client.toggleCategoryCreationPage(false);
		client.loadSettings("categoriesSettings");
		if(source == "UI")
		{
			var eventData = {
				"type": "category",
				"action": "add",
				"data": category,
			}
			if(isEdit)
			{
				eventData["data-id"] = category.id;
				eventData.action = "edit";
			}
			app.addEvent(eventData);
		}
	})
	
}


client.renderCategories = function(categoryList) {
    const container = document.getElementById("categoriesList");

	container.innerHTML = "";

    container.innerHTML = categoryList.map(category => `
        <div class="category-row">
            <button class="remove-btn"
                    onclick="client.onRemoveCategory('${category.id}')">
                &minus;
            </button>

            <span class="category-name">${category.name}</span>

			<span class="category-type category-type-${category.type.toLowerCase()}">${category.type}</span>

            <button class='editCategoryButton' onclick='client.onEditCategory(${JSON.stringify(category)})'>
				Edit
			</button>
        </div>
    `).join("");
}

client.onRemoveCategory = function(id, source="UI") {
    // TODO: Implement remove logic
	db.deleteCategory(id).then(function(){
		client.toast("category deleted");
		client.loadSettings("categoriesSettings")
		if(source == "UI")
		{
			app.addEvent({
				"type": "category",
				"action": "delete",
				"data": id,
			})	
		}
	})
}

client.onEditCategory = function(category) {
    
	client.toggleCategoryCreationPage(true, category)
}

client.editCategory = function(category, source = 'UI'){
	db.addCategory(category).then(function(){
		if(source == 'UI')
		{
			app.addEvent({
				"type": "category",
				"action": "edit",
				"data": data,
			})	
		}
		client.toast("category edited");
		client.closeCategoryPopup();
	})
}

client.closeCategoryPopup = function()
{
	document.getElementById("categoryName").value = "";
	document.getElementById("categoryModal").style.display = "none";
}

client.toggleCategoryCreationPage = function(open = true, category = null)
{
	if(open)
	{
		document.getElementById("categoryName").value = "";
		document.getElementById("categoryId").value = "";
		if(category)
		{
			document.getElementById("categoryName").value = category.name;
			document.getElementById("categoryId").value = category.id;
			document.getElementById("categoryType").value = category.type;
		}
		document.getElementById("categoryModal").style.display = "flex";
		
	}
	else{
		document.getElementById("categoryModal").style.display = "none";
	}
	
}

client.toggleSection = function(header) {
  const content = header.nextElementSibling;
  const arrow = header.querySelector(".arrow");

  content.classList.toggle("hide");
  arrow.classList.toggle("rotate");
}

client.initAlertYear = function()
{
	const yearSelect = document.getElementById("year-alert-form-select");

	const currentYear = 2026;
	const totalYears = 100;

	for (let i = 0; i < totalYears; i++) {
		const year = currentYear + i;

		const option = document.createElement("option");
		option.value = year;
		option.textContent = year;

		yearSelect.appendChild(option);
	}
}

client.addAlert = function()
{
	client.initCategoriesDropdown("Expense", "alert-form-select-type")
	client.initAlertYear(100);
	client.openAlertModal();
}

client.openAlertModal = function(){
  document.getElementById("alertModal").style.display = "flex";
}
client.closeAlertModal = function(){
  document.getElementById("alertModal").style.display = "none";
}

client.onAlertTransactionTypeChange = function(type)
{
	if(type == "category")
	{
		client.initCategoriesDropdown("Expense", "alert-form-select-type")
	}
	else{
		client.initAccountsDropdown("alert-form-select-type")
	}
	
}

client.onBudgetTransactionTypeChange = function(type)
{
	if(type == "category")
	{
		client.initCategoriesDropdownBudget("Expense", "budget-form-select-type")
	}
	else{
		client.initAccountsDropdownBudget("budget-form-select-type")
	}
	
}

client.getAlertData = function()
{
	var alertName = document.getElementById("alertName").value;
	var type = document.querySelector('input[name="alertType"]:checked')?.value;
	var typeValue = document.getElementById("alert-form-select-type").value;
	var amount = document.getElementById("alert-amount").value;
	var comp = document.getElementById("alert-form-select-comp").value;
	var priority = document.querySelector('input[name="priority"]:checked')?.value;
	var month = document.getElementById("month-alert-form-select").value;
	var year = document.getElementById("year-alert-form-select").value;

	return {
		name: alertName,
		type: type,
		value: typeValue,
		amount: amount,
		comparator: comp,
		priority: priority,
		month: month,
		year: year,
		enabled: true,
		id: app.getUUID()
	}

}
client.validateAlert = function(data)
{
	if(!data.name)
	{
		client.toast("Name is mandatory");
		return false;
	}
	if(!data.value)
	{
		client.toast("Type value is mandatory");
		return false;
	}
	if(!data.amount)
	{
		client.toast("Amount is required");
		return false;
	}
	return true;
}

client.saveAlert = async function(source = 'UI')
{
	var data = client.getAlertData();
	var isValid = client.validateAlert(data);
	if(!isValid)
	{
		return;
	}
	db.addAlert(data).then(function(){
		if(source == 'UI')
		{
			app.addEvent({
				"type": "alert",
				"action": "add",
				"data": data,
			})	
		}
		client.toast("Alert saved");
		client.closeAlertModal();
		client.loadSettings("alertSettings");
	})
	

}


client.renderAlerts = function(alerts) {
    const container = document.querySelector(".section-alerts");

    // Clear existing alerts
    container.innerHTML = "";

    alerts.forEach(alert => {
        const alertDiv = document.createElement("div");
        alertDiv.className = "alert-item";
        alertDiv.dataset.id = alert.id;
		var list = alert.type == "category" ? state.categories : state.accounts;
		var value = client.getItemById(list, alert.value)?.name;
        alertDiv.innerHTML = `
			<span class='alert-delete-button remove-btn' onclick='client.deleteAlert(this)' id='${alert.id}'>-</span>
            <span>${alert.name}</span>
            <span class='alert-display-conditions'> ${value} ${alert.comparator} ${alert.amount} </span>
            <span>${alert.priority}</span>
			<input type="checkbox" class='alert-enabled' onchange='client.enableAlert(this)' data-id='${alert.id}' ${alert.enabled ? 'checked' : ''}>
        `;

        container.appendChild(alertDiv);
    });
}

client.enableAlert = function(target, source = 'UI')
{
	var id = target.getAttribute("data-id");
	var enabled = target.checked;

	var alertData = client.getItemById(state.alerts, id)
	alertData.enabled = enabled;
	db.addAlert(alertData).then(function(){
		if(source == 'UI')
		{
			app.addEvent({
				"type": "alert",
				"action": "edit",
				"data": alertData,
			})	
		}
		client.toast("Alert has been " + (enabled ? "enabled" : "disabled"));
		client.loadSettings("alertSettings");
	})
}


client.enableBudgetAlert = function(target, source = 'UI')
{
	var id = target.getAttribute("data-id");
	var enabled = target.checked;
	var budgetData = client.getItemById(state.budgets, id)
	budgetData.enabled = enabled;
	db.addBudget(budgetData).then(function(){

		if(source == 'UI')
		{
			app.addEvent({
				"type": "budget",
				"action": "edit",
				"data": budgetData,
				"data-id": id
			})	
		}
		client.toast("Budget has been " + (enabled ? "enabled" : "disabled"));
		client.loadSettings("alertSettings");
		
	})
}


client.deleteAlert = function(target, source = "UI")
{
	var alertID = target.getAttribute("id");
	db.deleteAlert(alertID).then(function(){
		if(source == 'UI')
		{
			app.addEvent({
				"type": "alert",
				"action": "delete",
				"data": alertID,
			})	
		}
		client.toast("Alert deleted");
		client.loadSettings("alertSettings")
	})
}


client.addBudget = function()
{
	client.initCategoriesDropdownBudget("Expense", "budget-form-select-type")
	client.openBudgetModal();
}

client.openBudgetModal = function(){
  document.getElementById("budgetModal").style.display = "flex";
}
client.closeBudgetModal = function(){
  document.getElementById("budgetModal").style.display = "none";
}

client.onBudgetransactionTypeChange = function(type)
{
	if(type == "category")
	{
		client.initCategoriesDropdownBudget("Expense", "budget-form-select-type")
	}
	else{
		client.initAccountsDropdownBudget("budget-form-select-type")
	}
	
}

client.getBudgetData = function()
{
	var budgetName = document.getElementById("budgetName").value;
	var type = document.querySelector('input[name="budgetType"]:checked')?.value;
	var typeValue = document.getElementById("budget-form-select-type").value;
	var amount = document.getElementById("budget-amount").value;
	var comp = ">=";
	var priority = "Critical"

	return {
		name: budgetName,
		type: type,
		value: typeValue,
		amount: amount,
		comparator: comp,
		priority: priority,
		month: null,
		year: null,
		enabled: true,
		id: app.getUUID()
	}

}
client.validateBudget = function(data)
{
	if(!data.name)
	{
		client.toast("Name is mandatory");
		return false;
	}
	if(!data.value)
	{
		client.toast("Type value is mandatory");
		return false;
	}
	if(!data.amount)
	{
		client.toast("Amount is required");
		return false;
	}
	return true;
}

client.saveBudget = async function(source = 'UI')
{
	var data = client.getBudgetData();
	var isValid = client.validateBudget(data);
	if(!isValid)
	{
		return;
	}
	db.addBudget(data).then(function(){
		if(source == 'UI')
		{
			app.addEvent({
				"type": "budget",
				"action": "add",
				"data": data,
			})	
		}
		client.toast("Budget saved");
		client.closeBudgetModal();
		app.loadPage("budget");
	})
	
}

client.deleteBudget = function(target, source = 'UI')
{
	var budgetID = target.getAttribute("id");
	db.deleteBudget(budgetID).then(function(){
		if(source == 'UI')
		{
			app.addEvent({
				"type": "budget",
				"action": "delete",
				"data": budgetID,
			})	
		}
		client.toast("budget deleted");
		app.loadPage("budget");
	})
}


client.renderBudgets = function(budgets) {
    const container = document.querySelector(".section-budgets");

    // Clear existing budgets
    container.innerHTML = "";

    budgets.forEach(budget => {
        const budgetDiv = document.createElement("div");
        budgetDiv.className = "budget-item";
        budgetDiv.dataset.id = budget.id;
		var list = budget.type == "category" ? state.categories : state.accounts;
		var value = client.getItemById(list, budget.value)?.name;
        budgetDiv.innerHTML = `
            <span>${budget.name}</span>
			<span>${budget.amount}</span>
			<input type="checkbox" class='budget-enabled' onchange='client.enableBudgetAlert(this)' data-id='${budget.id}' ${budget.enabled ? 'checked' : ''}>
        `;

        container.appendChild(budgetDiv);
    });
}

client.renderBudgetsList = function(budgets, transactions)
{
	const container = document.querySelector(".budgets-list");
    if (!container) return;

    container.innerHTML = "";

    budgets.forEach(budget => {

        let spent = 0;

        transactions.forEach(group => {
            group.transactions.forEach(tx => {

				if(tx.type === 'expense')
				{
					if (budget.type === "account" && tx.account === budget.value) {
						spent += Number(tx.amount);
					}

					if (budget.type === "category" && tx.category === budget.value) {
						spent += Number(tx.amount);
					}
				}
                

            });
        });


        const limit = Number(budget.amount);
        const percent = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0;

        const row = document.createElement("div");
        row.className = "budget-card";
		var typeValue = client.getItemById(budget.type === 'account' ? state.accounts : state.categories, budget.value)?.name;

        row.innerHTML = `
            <div class="budget-top">
                <div class="budget-info">
                    <div class="budget-name">${budget.name}</div>
                    <div class="budget-type">Type: ${budget.type} [ ${typeValue} ]</div>
                </div>

                <div class="budget-limit">${limit}</div>
				<span class='remove-btn' onclick='client.deleteBudget(this)' id='${budget.id}'> - </span>
            </div>

            <div class="budget-spent">
                Spent: ${spent} / ${limit}
            </div>

            <div class="budget-progress">
                <div class="budget-progress-red" style="width:${percent}%"></div>
            </div>
        `;

        container.appendChild(row);
    });

}

app.getDeviceId = async function()
{
	return db.getSetting("deviceId").then(async function(data)
	{
		if(data)
		{
			return data;
		}
		var deviceId =  app.getUUID();
		await db.setSetting("deviceId", deviceId);
		return deviceId;
	})
}

client.postTransactionCRUD = function(eventData)
{
	var eventType = eventData.type;
	if(eventType == 'transaction')
	{
		var action = eventData.action;
		if(action == 'add' || action == 'edit')
		{
			app.getAllAlerts(eventData).then(function(validAlerts){
				validAlerts.forEach(alert => {
					client.showSystemAlert(alert);
				})
			})
		}
		
	}
}

app.getAllAlerts = function(eventData)
{
	let validAlerts = [];
	return Promise.all([db.getAlerts(), db.getTransactionsByMonth(new Date().getFullYear(), new Date().getMonth()), db.getBudgets()]).then(function(data)
	{
		const allAlerts = data[0];
		const transactions = data[1];
		const budgets = data[2];

		for (const alert of allAlerts) {

			if (!alert.enabled) continue;

			const currentTransaction = eventData.data;

			// Ignore alerts that don't apply to this transaction
			if (currentTransaction[alert.type] !== alert.value) {
				continue;
			}

			if (currentTransaction.type === 'income') {
				continue;
			}

			// Sum all matching transactions
			const total = transactions
				.filter(t => t[alert.type] === alert.value)
				.reduce((sum, t) => sum + Number(t.amount), 0);

			const target = Number(alert.amount);

			let triggered = false;

			switch (alert.comparator) {
				case ">":
					triggered = total > target;
					break;
				case ">=":
					triggered = total >= target;
					break;
				case "<":
					triggered = total < target;
					break;
				case "<=":
					triggered = total <= target;
					break;
				case "=":
				case "==":
					triggered = total === target;
					break;
			}

			if (triggered) {
				validAlerts.push({
					...alert,
					currentValue: total
				});
			}
		}


		for (const budget of budgets) {

			if (!budget.enabled) continue;

			const currentTransaction = eventData.data;

			// Ignore alerts that don't apply to this transaction
			if (currentTransaction[alert.type] !== alert.value) {
				continue;
			}

			if (currentTransaction.type === 'income') {
				continue;
			}

			// Sum all matching transactions
			const total = transactions
				.filter(t => t[budget.type] === budget.value)
				.reduce((sum, t) => sum + Number(t.amount), 0);

			const target = Number(budget.amount);

			let triggered = false;

			switch (budget.comparator) {
				case ">":
					triggered = total > target;
					break;
				case ">=":
					triggered = total >= target;
					break;
				case "<":
					triggered = total < target;
					break;
				case "<=":
					triggered = total <= target;
					break;
				case "=":
				case "==":
					triggered = total === target;
					break;
			}

			if (triggered) {
				validAlerts.push({
					...budget,
					currentValue: total,
					alertMode: "budget"
				});
			}
		}

		return validAlerts;
	})
}

client.showSystemAlert = function(alertData)
{
	let title = `${alertData.name} triggered!`;

	if(alertData.alertMode == 'budget')
	{
		title = `You budget alert ${alertData.name} is triggered`;
	}

	var valueName = alertData.type == 'category' ? client.getItemById(state.categories, alertData.value)?.name : client.getItemById(state.accounts, alertData.value)?.name;
	if(!valueName)
	{
		valueName = "***";
	}

	// const type = (alertData.priority == 'normal') ? "info" : (alertData.priority === 'medium') ? "warning" : "error";
	const message = `Your condition for ${alertData.type} ${valueName} ${alertData.comparator} ${alertData.amount} has been satisfied. \n Current value : ${alertData.currentValue}`;
	client.displaySystemAlert({"priority": alertData.priority, "title": title, "message": message});
}

client.displaySystemAlert = function (data) {
	let priority = data.priority ? data.priority : "normal";
	let title = data.title;
	let message = data.message;

    let container = document.getElementById("systemAlertContainer");

    if (!container) {
        container = document.createElement("div");
        container.id = "systemAlertContainer";
        document.body.appendChild(container);
    }

    const icons = {
        normal: `
            <span class="systemAlertIcon normal">
                <span>!</span>
            </span>
        `,
        medium: `
            <span class="systemAlertIcon medium">
                <span>!</span>
            </span>
        `,
        critical: `
            <span class="systemAlertIcon critical">
                <span>!</span>
            </span>
        `
    };

    const alert = document.createElement("div");
    alert.className = "systemAlertOverlay";
    alert.style.zIndex = 1000 + container.children.length;

    alert.innerHTML = `
        <div class="systemAlert">
            <div class="systemAlertTitle">
                ${title}
            </div>

            <div class="systemAlertBody">
                ${icons[priority] || icons.normal}
                <div class="systemAlertMessage">
                    ${message}
                </div>
            </div>

            <div class="systemAlertButtons">
                <button class="systemAlertOk">OK</button>
            </div>
        </div>
    `;

    container.appendChild(alert);

    function close() {
        alert.remove();

        if (!container.children.length) {
            container.remove();
        }
    }

    alert.querySelector(".systemAlertOk").onclick = close;

    return {
        close,
        element: alert
    };
};


client.loadTheme = async function() {

    const savedTheme = await db.getSetting("theme");

    // Remove any existing theme classes
    document.body.classList.remove(
        "theme-dark",
        "theme-ocean",
        "theme-emerald",
        "theme-amoled",
        "theme-warm",
		"theme-rose",
		"theme-sand",
		"theme-coffee",
		"theme-arctic",
		"theme-sunset",
		"theme-burgundy"
    );

    if(savedTheme) {
        document.body.classList.add(savedTheme);
    }
    else {
        // default theme
        document.body.classList.add("theme-default");
    }
}


client.changeTheme = async function(themeName) {

    document.body.classList.remove(
        "theme-dark",
        "theme-ocean",
        "theme-emerald",
        "theme-amoled",
        "theme-warm",
		"theme-default",
		"theme-rose",
		"theme-sand",
		"theme-coffee",
		"theme-arctic",
		"theme-sunset",
		"theme-burgundy"
    );

    document.body.classList.add(themeName);

    await db.setSetting("theme", themeName);
}


client.initThemeSelector = async function(){

    const selector = document.getElementById("themeSelector");

    const currentTheme = await db.getSetting("theme");

    if(currentTheme)
        selector.value = currentTheme;

    selector.addEventListener("change", async(e)=>{

        await client.changeTheme(e.target.value);

    });

}

client.renderLine = function(stats){

    document.querySelector(".line").style.display = 'block';

    const labels = stats.map(x => x.label);
    const values = stats.map(x => x.percentage);

    if(client.lineChart)
        client.lineChart.destroy();

    client.lineChart = new Chart(document.getElementById("lineChart"), {
        type: "line",
        data: {
            labels,
            datasets: [{	
                label: "Percentage",
                data: values,
                // borderColor: "#36A2EB",
                backgroundColor: chartColors.slice(0, values.length),
                // fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                },
				tooltip: {
					callbacks: {
						label(context) {
							const d = stats[context.dataIndex];

							return [
								d.label,
								`Amount: ${d.amount}`,
								`Transactions: ${d.count}`,
								`Average: ${d.average}`,
								`${d.percentage.toFixed(1)}%`
							];
						}
					}
				}
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });

}

client.renderDoughnut = function(stats){

    document.querySelector(".doughnut").style.display = 'block';

    const labels = stats.map(x => x.label);
    const values = stats.map(x => x.percentage);

    if(client.doughnutChart)
        client.doughnutChart.destroy();

    client.doughnutChart = new Chart(document.getElementById("doughnutChart"), {
        type: "doughnut",
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: chartColors.slice(0, values.length)
            }]
        },
        options: {
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });

}

client.renderPolarArea = function(stats){

    document.querySelector(".polarArea").style.display = 'block';

    const labels = stats.map(x => x.label);
    const values = stats.map(x => x.percentage);

    if(client.polarAreaChart)
        client.polarAreaChart.destroy();

    client.polarAreaChart = new Chart(document.getElementById("polarAreaChart"), {
        type: "polarArea",
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: chartColors.slice(0, values.length)
            }]
        },
        options: {
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });

}

client.renderRadar = function(stats){

    document.querySelector(".radar").style.display = 'block';

    const labels = stats.map(x => x.label);
    const values = stats.map(x => x.percentage);

    if(client.radarChart)
        client.radarChart.destroy();

    client.radarChart = new Chart(document.getElementById("radarChart"), {
        type: "radar",
        data: {
            labels,
            datasets: [{
                label: "Percentage",
                data: values,
                backgroundColor: "rgba(75,192,192,0.2)",
                borderColor: "#4BC0C0",
                pointBackgroundColor: "#4BC0C0",
                borderWidth: 2
            }]
        },
        options: {
            plugins: {
                legend: {
                    display: false
                },
				tooltip: {
					callbacks: {
						label(context) {
							const d = stats[context.dataIndex];

							return [
								d.label,
								`Amount: ${d.amount}`,
								`Transactions: ${d.count}`,
								`Average: ${d.average}`,
								`${d.percentage.toFixed(1)}%`
							];
						}
					}
				}
            },
            scales: {
                r: {
                    beginAtZero: true
                }
            }
        }
    });

}

client.renderBubble = function(stats){

    document.querySelector(".bubble").style.display = 'block';

    const data = stats.map((x, i) => ({
        x: i + 1,
        y: x.percentage,
        r: Math.max(5, x.percentage / 2)
    }));

    if(client.bubbleChart)
        client.bubbleChart.destroy();

    client.bubbleChart = new Chart(document.getElementById("bubbleChart"), {
        type: "bubble",
        data: {
            datasets: [{
                label: "Percentage",
                data: data,
                backgroundColor: chartColors.slice(0, data.length)
            }]
        },
        options: {
            plugins: {
                legend: {
                    display: false
                },
				tooltip: {
					callbacks: {
						label(context) {
							const d = stats[context.dataIndex];

							return [
								d.label,
								`Amount: ${d.amount}`,
								`Transactions: ${d.count}`,
								`Average: ${d.average}`,
								`${d.percentage.toFixed(1)}%`
							];
						}
					}
				}
            },
            scales: {
                x: {
                    beginAtZero: true
                },
                y: {
                    beginAtZero: true
                }
            }
        }
    });

}

client.renderScatter = function(stats){

    document.querySelector(".scatter").style.display = 'block';

    const data = stats.map((x, i) => ({
        x: i + 1,
        y: x.percentage
    }));

    if(client.scatterChart)
        client.scatterChart.destroy();

    client.scatterChart = new Chart(document.getElementById("scatterChart"), {
        type: "scatter",
        data: {
            datasets: [{
                label: "Percentage",
                data: data,
                backgroundColor: chartColors.slice(0, data.length)
            }]
        },
        options: {
            plugins: {
                legend: {
                    display: false
                },
				tooltip: {
					callbacks: {
						label(context) {
							const d = stats[context.dataIndex];

							return [
								d.label,
								`Amount: ${d.amount}`,
								`Transactions: ${d.count}`,
								`Average: ${d.average}`,
								`${d.percentage.toFixed(1)}%`
							];
						}
					}
				}
            },
            scales: {
                x: {
                    beginAtZero: true
                },
                y: {
                    beginAtZero: true
                }
            }
        }
    });

}