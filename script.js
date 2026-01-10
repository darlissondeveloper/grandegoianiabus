// VERSÃO COMPLETA E CORRIGIDA
document.addEventListener('DOMContentLoaded', () => {
    // ---- SELETORES DO DOM ---- //
    const tabs = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    const formAdicionarCartao = document.getElementById('form-adicionar-cartao');
    const tipoCartaoSelect = document.getElementById('tipo-cartao');
    const saldoInicialContainer = document.getElementById('saldo-inicial-container');
    const saldoInicialInput = document.getElementById('saldo-inicial');
    const formAdicionarRecarga = document.getElementById('form-adicionar-recarga');
    const formRegistrarViagem = document.getElementById('form-registrar-viagem');
    const cartaoParaRecargaSelect = document.getElementById('cartao-para-recarga');
    const cartaoUtilizadoSelect = document.getElementById('cartao-utilizado');
    const cardListDiv = document.getElementById('card-list');
    const tripListDiv = document.getElementById('trip-list');
    const checkIntegracao = document.getElementById('check-integracao');
    const valorTarifaInput = document.getElementById('valor-tarifa');
    const checkVincularViagem = document.getElementById('check-vincular-viagem');
    const tituloViagemInput = document.getElementById('titulo-viagem');
    const calendarContainer = document.getElementById('calendar-container');
    const tripListHeader = document.getElementById('trip-list-header');
    const showAllTripsBtn = document.getElementById('show-all-trips-btn');

    // ---- ESTADO DA APLICAÇÃO (DADOS) ---- //
    let cards = JSON.parse(localStorage.getItem('sitfor_cards')) || [];
    let trips = JSON.parse(localStorage.getItem('sitfor_trips')) || [];
    let calendarDate = new Date();

    // ---- FUNÇÕES DE LÓGICA ---- //

    const saveData = () => {
        localStorage.setItem('sitfor_cards', JSON.stringify(cards));
        localStorage.setItem('sitfor_trips', JSON.stringify(trips));
    };
    
    const getCardClass = (typeName) => {
        const normalized = typeName.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return 'card-' + normalized.toLowerCase().replace(/ /g, '-');
    };

    const renderCards = () => {
        cardListDiv.innerHTML = '';
        if (cards.length === 0) {
            cardListDiv.innerHTML = '<p class="empty-message">Nenhum cartão cadastrado. Adicione um cartão para começar.</p>';
        } else {
            cards.forEach(card => {
                const cardElement = document.createElement('div');
                cardElement.className = `card-item ${getCardClass(card.type)}`;
                
                let balanceHtml = card.balance !== null 
                    ? `<p>Saldo: <strong>R$ ${card.balance.toFixed(2).replace('.', ',')}</strong></p>` 
                    : '<p>Passe Livre</p>';
                
                let rechargeHistoryHtml = '';
                if(card.lastRecharge) {
                    const rechargeDate = new Date(card.lastRecharge.date);
                    rechargeDate.setDate(rechargeDate.getDate() + 1);
                    const formattedDate = rechargeDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
                    rechargeHistoryHtml = `<div class="recharge-history">Última recarga: R$ ${card.lastRecharge.amount.toFixed(2).replace('.',',')} em ${formattedDate}</div>`;
                }

                cardElement.innerHTML = `
                    <div class="card-actions">
                        <button class="delete-card-btn" data-id="${card.id}">&#10006;</button>
                    </div>
                    <h3>${card.type}</h3>
                    ${balanceHtml}
                    ${rechargeHistoryHtml}
                `;
                cardListDiv.appendChild(cardElement);

                cardElement.querySelector('.delete-card-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm(`Tem certeza que deseja excluir o cartão "${card.type}"?`)) {
                        deleteCard(card.id);
                    }
                });
            });
        }
        updateCardSelects();
    };
    
    const renderTrips = (tripsToRender) => {
        tripListDiv.innerHTML = '';
        if (tripsToRender.length === 0) {
            tripListDiv.innerHTML = '<p class="empty-message">Nenhuma viagem encontrada para esta data.</p>';
        } else {
            tripsToRender.sort((a, b) => new Date(b.datetime) - new Date(a.datetime));
            
            tripsToRender.forEach(trip => {
                const tripElement = document.createElement('div');
                tripElement.className = 'trip-item';
                
                const tripDate = new Date(trip.datetime);
                const formattedDate = tripDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
                const formattedTime = tripDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

                const photoHtml = trip.photoUrl ? `<img src="${trip.photoUrl}" alt="Foto de ${trip.vehicleModel}">` : '';

                tripElement.innerHTML = `
                    <div class="trip-summary">
                        <h3>${trip.title}</h3>
                        <span>${formattedDate} às ${formattedTime}</span>
                    </div>
                    <div class="trip-details">
                        ${photoHtml}
                        <p><strong>Veículo:</strong> ${trip.vehicleModel} (${trip.prefix})</p>
                        <p><strong>Engine:</strong> ${trip.engine}</p>
                        <p><strong>Empresa:</strong> ${trip.company}</p>
                        <p><strong>Linha de Embarque:</strong> ${trip.line}</p>
                        <p><strong>Ponto de Embarque:</strong> ${trip.boardingPoint || 'Não informado'}</p>
                        <p><strong>Ponto de Desembarque:</strong> ${trip.deboardingPoint || 'Não informado'}</p>
                        <p><strong>Cartão:</strong> ${trip.cardUsedName}</p>
                        <p><strong>Tarifa Paga:</strong> R$ ${trip.farePaid.toFixed(2).replace('.', ',')}</p>
                        <div class="trip-actions">
                             <button class="delete-trip-btn" data-id="${trip.id}">Excluir</button>
                        </div>
                    </div>
                `;
                tripListDiv.appendChild(tripElement);
                
                tripElement.querySelector('.trip-summary').addEventListener('click', () => tripElement.classList.toggle('expanded'));
                tripElement.querySelector('.delete-trip-btn').addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (confirm(`Tem certeza que deseja excluir a viagem "${trip.title}"?`)) deleteTrip(trip.id);
                });
            });
        }
    };

    const getYYYYMMDD = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };
    
    const generateCalendar = (year, month) => {
        calendarContainer.innerHTML = '';
        const today = new Date();
        const todayStr = getYYYYMMDD(today);
        
        const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const dayNames = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startDayIndex = firstDay.getDay();

        const tripDates = new Set(trips.map(trip => getYYYYMMDD(new Date(trip.datetime))));

        let html = `
            <div class="calendar-header">
                <button id="prev-month-btn">&lt;</button>
                <h3>${monthNames[month]} ${year}</h3>
                <button id="next-month-btn">&gt;</button>
            </div>
            <div class="calendar-grid">
        `;
        
        dayNames.forEach(name => { html += `<div class="day-name">${name}</div>`; });
        
        for (let i = 0; i < startDayIndex; i++) {
            html += `<div class="calendar-day empty"></div>`;
        }
        
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = getYYYYMMDD(new Date(year, month, day));
            let classes = 'calendar-day';
            if (dateStr === todayStr) classes += ' today';
            if (tripDates.has(dateStr)) classes += ' day-with-trip';

            html += `<div class="${classes}" data-date="${dateStr}">${day}</div>`;
        }
        
        html += `</div>`;
        calendarContainer.innerHTML = html;

        document.getElementById('prev-month-btn').addEventListener('click', () => {
            calendarDate.setMonth(calendarDate.getMonth() - 1);
            generateCalendar(calendarDate.getFullYear(), calendarDate.getMonth());
        });
        document.getElementById('next-month-btn').addEventListener('click', () => {
            calendarDate.setMonth(calendarDate.getMonth() + 1);
            generateCalendar(calendarDate.getFullYear(), calendarDate.getMonth());
        });
        
        calendarContainer.querySelectorAll('.calendar-day:not(.empty)').forEach(dayEl => {
            dayEl.addEventListener('click', (e) => {
                const selectedDate = e.target.dataset.date;
                filterTripsByDate(selectedDate);
                
                calendarContainer.querySelectorAll('.calendar-day.selected').forEach(el => el.classList.remove('selected'));
                e.target.classList.add('selected');
            });
        });
    };
    
    const filterTripsByDate = (dateStr) => {
        const filteredTrips = trips.filter(trip => getYYYYMMDD(new Date(trip.datetime)) === dateStr);
        renderTrips(filteredTrips);

        const displayDate = new Date(`${dateStr}T12:00:00`); // Use T12:00 para evitar problemas de fuso
        tripListHeader.textContent = `Viagens de ${displayDate.toLocaleDateString('pt-BR', {day: '2-digit', month:'long', year:'numeric'})}`;
        showAllTripsBtn.style.display = 'inline-block';
    };

    showAllTripsBtn.addEventListener('click', () => {
        renderTrips(trips);
        tripListHeader.textContent = 'Todas as Viagens';
        showAllTripsBtn.style.display = 'none';
        calendarContainer.querySelectorAll('.calendar-day.selected').forEach(el => el.classList.remove('selected'));
    });
    
    const updateCardSelects = () => {
        cartaoParaRecargaSelect.innerHTML = '';
        cartaoUtilizadoSelect.innerHTML = '';
        if(cards.length === 0) {
            let defaultOption = '<option disabled selected>Cadastre um cartão primeiro</option>';
            cartaoParaRecargaSelect.innerHTML = defaultOption;
            cartaoUtilizadoSelect.innerHTML = defaultOption;
            return;
        }
        cards.forEach(card => {
            const option = `<option value="${card.id}">${card.type} (Saldo: R$ ${card.balance !== null ? card.balance.toFixed(2).replace(',', '.') : 'N/A'})</option>`;
            cartaoParaRecargaSelect.innerHTML += option;
            cartaoUtilizadoSelect.innerHTML += option;
        });
    };

    // ---- MANIPULADORES DE EVENTOS ---- //
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.getAttribute('data-tab');
            tabContents.forEach(content => {
                content.id === target ? content.classList.add('active') : content.classList.remove('active');
            });
            
            if (target === 'minhas-viagens') {
                calendarDate = new Date();
                generateCalendar(calendarDate.getFullYear(), calendarDate.getMonth());
                showAllTripsBtn.click();
            }
        });
    });

    tipoCartaoSelect.addEventListener('change', () => {
        const cartoesSemSaldo = ["Passe Livre PcD", "Passe Livre Idoso"];
        if (cartoesSemSaldo.includes(tipoCartaoSelect.value)) {
            saldoInicialContainer.style.display = 'none';
            saldoInicialInput.required = false;
        } else {
            saldoInicialContainer.style.display = 'block';
            saldoInicialInput.required = true;
        }
    });

    formAdicionarCartao.addEventListener('submit', (e) => {
        e.preventDefault();
        const type = tipoCartaoSelect.value;
        const cartoesSemSaldo = ["Passe Livre PcD", "Passe Livre Idoso"];
        let balance = null;
        if (!cartoesSemSaldo.includes(type)) {
            balance = parseFloat(saldoInicialInput.value) || 0;
        }
        cards.push({ id: Date.now(), type, balance, lastRecharge: null });
        saveData();
        renderCards();
        formAdicionarCartao.reset();
        alert('Cartão adicionado com sucesso!');
        document.querySelector('.tab-button[data-tab="meus-cartoes"]').click();
    });
    
    const deleteCard = (id) => {
        cards = cards.filter(card => card.id !== id);
        saveData();
        renderCards();
    };

    formAdicionarRecarga.addEventListener('submit', (e) => {
        e.preventDefault();
        const cardId = parseInt(formAdicionarRecarga['cartao-para-recarga'].value);
        const amount = parseFloat(formAdicionarRecarga['valor-recarga'].value);
        const date = formAdicionarRecarga['data-recarga'].value;
        
        const card = cards.find(c => c.id === cardId);
        if (card && card.balance !== null) {
            card.balance += amount;
            card.lastRecharge = { amount, date };
            saveData();
            renderCards();
            alert(`Recarga de R$ ${amount.toFixed(2).replace('.',',')} registrada com sucesso!`);
            formAdicionarRecarga.reset();
        } else {
            alert('Não é possível adicionar recarga a este tipo de cartão.');
        }
    });
    
    checkIntegracao.addEventListener('change', () => {
        valorTarifaInput.disabled = checkIntegracao.checked;
        if (checkIntegracao.checked) valorTarifaInput.value = '';
    });

    checkVincularViagem.addEventListener('change', () => {
       tituloViagemInput.disabled = checkVincularViagem.checked;
       if(checkVincularViagem.checked && trips.length > 0) {
           tituloViagemInput.value = `Continuação de: ${trips[trips.length - 1].title}`;
       } else {
           tituloViagemInput.value = '';
       }
    });

    formRegistrarViagem.addEventListener('submit', (e) => {
        e.preventDefault();
        const formData = new FormData(formRegistrarViagem);
        const cardId = parseInt(formData.get('cartao-utilizado'));
        if (isNaN(cardId)) {
            alert('Erro: Nenhum cartão selecionado.');
            return;
        }
        const card = cards.find(c => c.id === cardId);
        let fare = parseFloat(formData.get('valor-tarifa')) || 0;
        if (checkIntegracao.checked) fare = 0;
        if (card.balance !== null && card.balance < fare) {
            alert('Saldo insuficiente!');
            return;
        }
        if (card.balance !== null) card.balance -= fare;
        const newTrip = {
            id: Date.now(),
            title: checkVincularViagem.checked && trips.length > 0 ? `Continuação de: ${trips[trips.length - 1].title}` : formData.get('titulo-viagem'),
            photoUrl: formData.get('foto-url'),
            vehicleModel: formData.get('modelo-veiculo'),
            engine: formData.get('engine-veiculo'),
            company: formData.get('empresa'),
            prefix: formData.get('prefixo').replace(/[^0-9]/g, ''),
            line: formData.get('linha'),
            boardingPoint: formData.get('ponto-embarque'),
            deboardingPoint: formData.get('ponto-desembarque'),
            cardUsedId: cardId,
            cardUsedName: card.type,
            datetime: formData.get('data-hora-viagem'),
            farePaid: fare,
            isContinuation: checkVincularViagem.checked
        };
        trips.push(newTrip);
        saveData();
        renderCards();
        alert('Viagem registrada com sucesso!');
        formRegistrarViagem.reset();
        valorTarifaInput.disabled = false;
        tituloViagemInput.disabled = false;
        document.querySelector('.tab-button[data-tab="minhas-viagens"]').click();
    });

    const deleteTrip = (id) => {
        const tripToDelete = trips.find(trip => trip.id === id);
        if (tripToDelete && tripToDelete.farePaid > 0) {
           const card = cards.find(c => c.id === tripToDelete.cardUsedId);
           if (card && card.balance !== null) card.balance += tripToDelete.farePaid;
        }
        trips = trips.filter(trip => trip.id !== id);
        saveData();
        
        generateCalendar(calendarDate.getFullYear(), calendarDate.getMonth());
        showAllTripsBtn.click();
        renderCards();
    };

    // ---- INICIALIZAÇÃO DA APLICAÇÃO ---- //
    const init = () => {
        renderCards();
        document.querySelector('.tab-button[data-tab="meus-cartoes"]').click();
    };

    init();
});