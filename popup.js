let classes = [];
let currentClassIndex = null;

document.addEventListener('DOMContentLoaded', function () {
    const classForm = document.getElementById('class-form');
    const gpaForm = document.getElementById('gpa-form');
    const classListDiv = document.getElementById('class-list');
    const resultDiv = document.getElementById('result');
    const scaleSection = document.getElementById('scale-section');
    const noClassMsg = document.getElementById('no-class-msg');
    const deleteClassBtn = document.getElementById('delete-class-btn');

    // Load saved data
    chrome.storage.local.get(['savedClasses'], (res) => {
        if (res.savedClasses) {
            classes = res.savedClasses;
            renderClassList();
        }
    });

    function saveData() {
        chrome.storage.local.set({ savedClasses: classes });
    }

    // --------------------
    // CLASS MANAGEMENT
    // --------------------
    classForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('classNameInput');
        const name = input.value.trim();
        if (!name) return;

        classes.push({ name, scales: [] });
        currentClassIndex = classes.length - 1;
        input.value = '';
        renderClassList();
        selectClass(currentClassIndex);
        saveData();
    });

    function renderClassList() {
        classListDiv.innerHTML = '';
        classes.forEach((c, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.innerText = c.name;
            btn.className = 'class-btn' + (i === currentClassIndex ? ' active-class' : '');
            btn.addEventListener('click', () => selectClass(i));
            classListDiv.appendChild(btn);
        });
    }

    function selectClass(i) {
        currentClassIndex = i;
        scaleSection.style.display = 'block';
        noClassMsg.style.display = 'none';
        renderClassList();
        renderScales();
    }

    deleteClassBtn.onclick = () => {
        classes.splice(currentClassIndex, 1);
        currentClassIndex = null;
        scaleSection.style.display = 'none';
        noClassMsg.style.display = 'block';
        renderClassList();
        saveData();
    };

    // --------------------
    // SCALE MANAGEMENT
    // --------------------
    gpaForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value.trim();
        const weight = Number(document.getElementById('scale').value);

        if (!name || weight <= 0 || weight > 100) return;

        classes[currentClassIndex].scales.push({
            name,
            weight,
            grades: [],
            isEditing: false
        });

        e.target.reset();
        renderScales();
        saveData();
    });

    function editScale(scaleIndex) {
        classes[currentClassIndex].scales[scaleIndex].isEditing = true;
        renderScales();
    }

    function deleteScale(scaleIndex) {
        classes[currentClassIndex].scales.splice(scaleIndex, 1);
        renderScales();
        saveData();
    }

    // --------------------
    // GRADE MANAGEMENT
    // --------------------
    function addGradeToScale(scaleIndex) {
        const input = document.createElement('input');
        input.type = 'number';
        input.placeholder = 'Grade %';

        const saveBtn = document.createElement('button');
        saveBtn.innerText = 'Save';

        const container = document.createElement('div');
        container.append(input, saveBtn);

        resultDiv.prepend(container);

        saveBtn.addEventListener('click', () => {
            const val = Number(input.value);
            if (!isNaN(val)) {
                classes[currentClassIndex].scales[scaleIndex].grades.push(val);
                renderScales();
                saveData();
            }
        });
    }

    function deleteGrade(scaleIndex, gradeIndex) {
        classes[currentClassIndex]
            .scales[scaleIndex]
            .grades.splice(gradeIndex, 1);

        renderScales();
        saveData();
    }

    // --------------------
    // RENDER SCALES
    // --------------------
    function renderScales() {
        resultDiv.innerHTML = '';
        const currentClass = classes[currentClassIndex];
        document.getElementById('current-class-title').innerText = currentClass.name;

        currentClass.scales.forEach((scale, index) => {
            const div = document.createElement('div');
            div.className = 'scale-item';

            const header = document.createElement('div');
            header.className = 'scale-header';

            if (scale.isEditing) {
                const nameInput = document.createElement('input');
                nameInput.value = scale.name;

                const weightInput = document.createElement('input');
                weightInput.type = 'number';
                weightInput.value = scale.weight;
                weightInput.style.width = '70px';

                const saveBtn = document.createElement('button');
                saveBtn.innerText = 'Save';
                saveBtn.addEventListener('click', () => {
                    scale.name = nameInput.value.trim();
                    scale.weight = Number(weightInput.value);
                    scale.isEditing = false;
                    renderScales();
                    saveData();
                });

                header.append(nameInput, weightInput, saveBtn);
            } else {
                const title = document.createElement('strong');
                title.innerText = `${scale.name} (${scale.weight}%)`;
                header.appendChild(title);
            }

            const btns = document.createElement('div');

            const addBtn = document.createElement('button');
            addBtn.innerText = '+ Grade';
            addBtn.addEventListener('click', () => addGradeToScale(index));

            const editBtn = document.createElement('button');
            editBtn.innerText = 'Edit';
            editBtn.addEventListener('click', () => editScale(index));

            const delBtn = document.createElement('button');
            delBtn.innerText = 'Delete';
            delBtn.style.background = '#e74c3c';
            delBtn.addEventListener('click', () => deleteScale(index));

            btns.append(addBtn, editBtn, delBtn);
            header.appendChild(btns);

            const ul = document.createElement('ul');
            scale.grades.forEach((g, gIndex) => {
                const li = document.createElement('li');

                const text = document.createElement('span');
                text.innerText = `${g}%`;

                const x = document.createElement('button');
                x.innerText = '✕';
                x.style.background = '#e74c3c';
                x.style.fontSize = '0.7rem';
                x.addEventListener('click', () =>
                    deleteGrade(index, gIndex)
                );

                li.append(text, x);
                ul.appendChild(li);
            });

            div.append(header, ul);
            resultDiv.appendChild(div);
        });

        calculateFinalGrade();
    }

    function calculateFinalGrade() {
        let total = 0;
        classes[currentClassIndex].scales.forEach(s => {
            if (s.grades.length) {
                const avg = s.grades.reduce((a, b) => a + b, 0) / s.grades.length;
                total += avg * (s.weight / 100);
            }
        });
        document.getElementById('final-grade-display').innerText =
            `Total Grade: ${total.toFixed(2)}%`;
    }
});
