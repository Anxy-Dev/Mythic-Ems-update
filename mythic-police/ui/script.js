let currentPatient = null;
let patientTimer = null;
let startTime = 0;
let isTestMode = false;

$(window).ready(function() {
    if (window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        isTestMode = true;
        console.log("Test mode enabled - Press 'T' to toggle demo UI");
    }

    window.addEventListener('message', (event) => {
        let data = event.data;
        
        switch(data.action) {
            case "open":
                openTreatmentUI(data);
                break;
            case "close":
                closeTreatmentUI();
                break;
            case "updateInjuries":
                updateInjuries(data.injuries);
                break;
            case "updateHealth":
                updateBodyPartHealth(data.part, data.health);
                break;
        }
    });
    $(document).on('keydown', function(e) {
        if (e.keyCode === 27) {
            closeTreatmentUI();
        }
        if (isTestMode && e.keyCode === 84) {
            if ($(".treatment-ui").is(":visible")) {
                closeTreatmentUI();
            } else {
                loadDemoData();
            }
        }
        if (isTestMode && e.keyCode === 68 && $(".treatment-ui").is(":visible")) {
            toggleDeadState();
        }
    });
    $("#revive-btn").on("click", function() {
        if (!isTestMode) {
            $.post("https://mythic-police/revive", JSON.stringify({
                patientId: currentPatient.serverId
            }));
        } else {
            console.log("Revive clicked - Patient would be revived");
            toggleDeadState();
        }
        closeTreatmentUI();
    });

    setupDragAndDrop();
    if (isTestMode) {
        console.log("Test mode detected - loading demo data");
        setTimeout(() => {
            loadDemoData();
        }, 100);
    }
});

function openTreatmentUI(data) {
    currentPatient = data;
    $(".patient-name").text(data.patientName || "Unknown");
    if (data.isDead) {
        $("body").addClass("dead-theme");
        $(".dead").show();
        $(".icon").hide();
        $(".anim").hide();
        $(".duzcizgi").show();
        $(".rev-list").show();
    } else {
        $("body").removeClass("dead-theme");
        $(".dead").hide();
        $(".icon").show();
        $(".anim").show();
        $(".duzcizgi").hide();
        $(".rev-list").hide();
    }
    if (data.injuryTime) {
        startTime = data.injuryTime;
        updateTimer();
        patientTimer = setInterval(updateTimer, 1000);
    }
    populateMedicalItems(data.medicalItems || []);
    populateBodyParts(data.bodyParts || {});
    populateInjuries(data.injuries || []);
    createBoneMarkers(data.bonePositions || []);
    $(".treatment-ui").show().addClass("show");
    $(".treatment-ui-s").show().addClass("show");
    $(".bone-list").addClass("show");
    if (!isTestMode) {
        $.post("https://mythic-police/setNuiFocus", JSON.stringify({ focus: true }));
    }
}

function closeTreatmentUI() {
    $(".treatment-ui").removeClass("show");
    $(".treatment-ui-s").removeClass("show");
    $(".bone-list").removeClass("show");
    
    setTimeout(() => {
        $(".treatment-ui").hide();
        $(".treatment-ui-s").hide();
    }, 1000);
    if (patientTimer) {
        clearInterval(patientTimer);
        patientTimer = null;
    }
    currentPatient = null;
    $(".ic-liste").html("");
    $(".status-health-list").html("");
    $(".com-ic-list").html("");
    $(".bone-list").html("");
    if (!isTestMode) {
        $.post("https://mythic-police/setNuiFocus", JSON.stringify({ focus: false }));
        $.post("https://mythic-police/close", JSON.stringify({}));
    }
}
function loadDemoData() {
    const demoData = {
        serverId: 1,
        patientName: "John Doe",
        isDead: false,
        medicalItems: [
            { name: "bandage", label: "Bandage", description: "Basic wound treatment", count: 15 },
            { name: "medicalkit", label: "Medical Kit", description: "Treat moderate injuries", count: 5 },
            { name: "traumakit", label: "Trauma Kit", description: "Stabilize critical patients", count: 2 },
            { name: "painkillers", label: "Painkillers", description: "Reduce pain", count: 8 },
            { name: "morphine", label: "Morphine", description: "Advanced pain relief", count: 3 },
        ],
        bodyParts: {
            head: { health: 75 },
            neck: { health: 100 },
            chest: { health: 45 },
            pelvis: { health: 80 },
            leftArm: { health: 60 },
            rightArm: { health: 90 },
            leftLeg: { health: 35 },
            rightLeg: { health: 100 }
        },
        injuries: [
            { label: "Head - Laceration", bodyPart: "Head_doc", count: 1, severity: 25 },
            { label: "Chest - Gunshot Wound", bodyPart: "Chest_doc", count: 2, severity: 55 },
            { label: "Left Arm - Fracture", bodyPart: "LArm_doc", count: 1, severity: 40 },
            { label: "Left Leg - Deep Cut", bodyPart: "LLeg_doc", count: 1, severity: 65 }
        ],
        bonePositions: [
            { id: "head", label: "Head", part: "head", screenX: 0.5, screenY: 0.15, health: 75 },
            { id: "neck", label: "Neck", part: "neck", screenX: 0.5, screenY: 0.22, health: 100 },
            { id: "chest", label: "Chest", part: "chest", screenX: 0.5, screenY: 0.35, health: 45 },
            { id: "pelvis", label: "Pelvis", part: "pelvis", screenX: 0.5, screenY: 0.48, health: 80 },
            { id: "leftArm", label: "L-Arm", part: "leftArm", screenX: 0.35, screenY: 0.38, health: 60 },
            { id: "rightArm", label: "R-Arm", part: "rightArm", screenX: 0.65, screenY: 0.38, health: 90 },
            { id: "leftLeg", label: "L-Leg", part: "leftLeg", screenX: 0.45, screenY: 0.70, health: 35 },
            { id: "rightLeg", label: "R-Leg", part: "rightLeg", screenX: 0.55, screenY: 0.70, health: 100 }
        ],
        injuryTime: Date.now() - (5 * 60 * 1000) // 5 minutes ago
    };
    
    console.log("Loading demo data...");
    openTreatmentUI(demoData);
}

function toggleDeadState() {
    if (!currentPatient) return;
    
    currentPatient.isDead = !currentPatient.isDead;
    
    if (currentPatient.isDead) {
        $("body").addClass("dead-theme");
        $(".dead").show();
        $(".icon").hide();
        $(".anim").hide();
        $(".duzcizgi").show();
        $(".rev-list").show();
        console.log("Patient is now DEAD - Revive button shown");
    } else {
        $("body").removeClass("dead-theme");
        $(".dead").hide();
        $(".icon").show();
        $(".anim").show();
        $(".duzcizgi").hide();
        $(".rev-list").hide();
        console.log("Patient is now ALIVE");
    }
}

function updateTimer() {
    const now = Date.now();
    const elapsed = Math.floor((now - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    $(".patient-time").text(`${minutes}:${seconds.toString().padStart(2, '0')}`);
}

function populateMedicalItems(items) {
    $(".ic-liste").html("");
    
    if (items.length === 0) {
        $(".ic-liste").html('<p style="color: rgba(255,255,255,0.5); font-size: 0.7rem; text-align: center;">No medical items available</p>');
        return;
    }
    
    items.forEach(item => {
        const html = `
            <div class="ic-item">
                <div class="ic-img" data-item="${item.name}" data-label="${item.label}">
                    <i class="fas fa-${getItemIcon(item.name)}"></i>
                </div>
                <div class="ic-ic">
                    <div class="ic-name">${item.label}</div>
                    <div class="ic-desc">${item.description || 'Medical supply'}</div>
                </div>
                <div class="ic-count">${item.count}</div>
            </div>
        `;
        $(".ic-liste").append(html);
    });
}

function populateBodyParts(bodyParts) {
    $(".status-health-list").html("");
    
    const parts = {
        head: { icon: 'fa-head-side-brain', label: 'Head' },
        neck: { icon: 'fa-head-side-cough', label: 'Neck' },
        chest: { icon: 'fa-vest', label: 'Chest' },
        pelvis: { icon: 'fa-person', label: 'Pelvis' },
        leftArm: { icon: 'fa-hand-back-fist', label: 'Left Arm' },
        rightArm: { icon: 'fa-hand-fist', label: 'Right Arm' },
        leftLeg: { icon: 'fa-person-walking', label: 'Left Leg' },
        rightLeg: { icon: 'fa-person-walking', label: 'Right Leg' }
    };
    
    Object.keys(parts).forEach(partKey => {
        const part = bodyParts[partKey] || { health: 100 };
        const info = parts[partKey];
        const healthColor = getHealthColor(part.health);
        
        const html = `
            <div class="status-list-item">
                <div class="status-list-item-img">
                    <i class="fas ${info.icon}"></i>
                </div>
                <div class="status-list-item-ic">
                    <div class="status-list-item-name">${info.label}</div>
                    <div class="status-prog">
                        <div class="status-perc ${partKey}-perc">${Math.round(part.health)}%</div>
                        <div class="status-c ${partKey}-status" style="width: ${part.health}%; background: ${healthColor};"></div>
                    </div>
                </div>
            </div>
        `;
        $(".status-health-list").append(html);
    });
}

function populateInjuries(injuries) {
    currentInjuries = injuries;
    $(".com-ic-list").html("");
    $(".human_doc .g").hide();
    if (injuries.length === 0) {
        $(".com-ic-list").html('<p style="color: rgba(255,255,255,0.5); font-size: 0.7rem; text-align: center;">No injuries detected</p>');
        if (currentPatient && (currentPatient.isDead || shouldShowRevive())) {
            $(".comb-list").hide();
            $(".rev-list").show();
            console.log("All injuries healed - showing revive option");
        }
        return;
    }
    $(".rev-list").hide();
    $(".comb-list").show();
    
    injuries.forEach(injury => {
        const html = `
            <div class="com-list-item">
                <div class="com-list-item-img">
                    <i class="fas fa-bandage"></i>
                </div>
                <div class="com-list-item-ic">
                    <div class="com-list-item-name">${injury.label}</div>
                </div>
                <div class="com-list-item-count">${injury.count || 1}</div>
            </div>
        `;
        $(".com-ic-list").append(html);
        if (injury.bodyPart) {
            $(`.${injury.bodyPart}_doc`).show();
        }
    });
}

function showBodyPartInjuries(bodyPart, boneId) {
    selectedBodyPart = { part: bodyPart, bone: boneId };
    const bodyPartMap = {
        'head': ['head'],
        'neck': ['neck'],
        'chest': ['chest', 'torso', 'spine'],
        'pelvis': ['pelvis', 'groin', 'hip'],
        'leftarm': ['larm', 'left arm', 'l-arm'],
        'rightarm': ['rarm', 'right arm', 'r-arm'],
        'leftleg': ['lleg', 'left leg', 'l-leg'],
        'rightleg': ['rleg', 'right leg', 'r-leg']
    };
    
    const searchTerms = bodyPartMap[bodyPart.toLowerCase()] || [bodyPart.toLowerCase()];
    const partInjuries = currentInjuries.filter(injury => {
        const injuryPart = injury.bodyPart ? injury.bodyPart.replace('_doc', '').toLowerCase() : '';
        const injuryLabel = injury.label.toLowerCase();
        
        return searchTerms.some(term => 
            injuryPart.includes(term) || injuryLabel.includes(term)
        );
    });
    
    console.log(`Showing injuries for ${bodyPart}:`, partInjuries);
    
    $(".com-ic-list").html("");
    
    if (partInjuries.length === 0) {
        $(".com-ic-list").html(`<p style="color: rgba(255,255,255,0.5); font-size: 0.7rem; text-align: center;">No injuries on ${bodyPart}</p>`);
        const currentHealth = parseInt($(`.bone-item[data-part="${bodyPart}"]`).find(".bone-item-per").text()) || 100;
        if (currentHealth < 100) {
            addHealButton(bodyPart, boneId, [], currentHealth);
        }
        return;
    }
    partInjuries.forEach(injury => {
        const severityColor = injury.severity > 50 ? '#db5c69' : injury.severity > 25 ? '#ff9800' : '#5cdbad';
        const html = `
            <div class="com-list-item" data-injury="${injury.label}">
                <div class="com-list-item-img">
                    <i class="fas fa-bandage" style="color: ${severityColor}"></i>
                </div>
                <div class="com-list-item-ic">
                    <div class="com-list-item-name">${injury.label}</div>
                    <div style="font-size: 0.6rem; color: rgba(255,255,255,0.5);">Severity: ${injury.severity}%</div>
                </div>
                <div class="com-list-item-count">${injury.count || 1}</div>
            </div>
        `;
        $(".com-ic-list").append(html);
    });
    
    addHealButton(bodyPart, boneId, partInjuries, null);
}

function addHealButton(bodyPart, boneId, injuries, currentHealth) {
    let totalSeverity = 0;
    injuries.forEach(injury => {
        totalSeverity += (injury.severity || 0);
    });
    let requiredItem = "bandage";
    let itemLabel = "Bandage";
    let itemIcon = "bandage";
    
    if (totalSeverity > 100) {
        requiredItem = "traumakit";
        itemLabel = "Trauma Kit";
        itemIcon = "kit-medical";
    } else if (totalSeverity > 50) {
        requiredItem = "medicalkit";
        itemLabel = "Medical Kit";
        itemIcon = "briefcase-medical";
    }
    
    const healBtn = `
        <div style="margin-top: 10px; padding: 8px; background: rgba(0,0,0,0.2); border-radius: 6px;">
            <div style="font-size: 0.65rem; color: rgba(255,255,255,0.6); margin-bottom: 5px; text-align: center;">
                Required: <i class="fas fa-${itemIcon}"></i> ${itemLabel}
            </div>
            <button id="heal-bodypart-btn" data-required="${requiredItem}" style="
                width: 100%;
                padding: 12px;
                background: linear-gradient(135deg, rgba(92, 219, 173, 0.2), rgba(92, 219, 173, 0.1));
                border: 1px solid rgba(92, 219, 173, 0.5);
                border-radius: 8px;
                color: #5cdbad;
                font-size: 0.9rem;
                font-weight: bold;
                cursor: pointer;
                transition: all 0.3s ease;
                text-transform: uppercase;
                letter-spacing: 1px;
            ">
                <i class="fas fa-hand-holding-medical"></i> Heal ${bodyPart}
            </button>
        </div>
    `;
    $(".com-ic-list").append(healBtn);
    $("#heal-bodypart-btn").on("click", function() {
        const required = $(this).data("required");
        healBodyPart(bodyPart, boneId, injuries, required);
    });
    $("#heal-bodypart-btn").hover(
        function() {
            $(this).css({
                'background': 'linear-gradient(135deg, rgba(92, 219, 173, 0.4), rgba(92, 219, 173, 0.2))',
                'box-shadow': '0 0 20px rgba(92, 219, 173, 0.5)'
            });
        },
        function() {
            $(this).css({
                'background': 'linear-gradient(135deg, rgba(92, 219, 173, 0.2), rgba(92, 219, 173, 0.1))',
                'box-shadow': 'none'
            });
        }
    );
}

function healBodyPart(bodyPart, boneId, injuries, requiredItem) {
    if (isTestMode) {
        const $itemElement = $(`.ic-img[data-item="${requiredItem}"]`);
        if ($itemElement.length === 0) {
            console.error(`You don't have ${requiredItem}`);
            alert(`You need a ${requiredItem} to heal this body part!`);
            return;
        }
        
        const $countElement = $itemElement.closest('.ic-item').find('.ic-count');
        const currentCount = parseInt($countElement.text()) || 0;
        
        if (currentCount <= 0) {
            console.error(`No ${requiredItem} remaining`);
            alert(`You don't have any ${requiredItem} left!`);
            return;
        }
        
        console.log(`Healing all injuries on ${bodyPart} with ${requiredItem}`);
        $countElement.text(currentCount - 1);
        const $bone = $(`[data-part="${bodyPart}"]`);
        const newHealth = 100;
        updateBodyPartHealth(bodyPart, newHealth);
        $bone.find(".bone-item-per").text(`${newHealth}%`);
        const bodyPartMap = {
            'head': ['head'],
            'neck': ['neck'],
            'chest': ['chest', 'torso', 'spine'],
            'pelvis': ['pelvis', 'groin', 'hip'],
            'leftarm': ['larm', 'left arm', 'l-arm', 'leftarm'],
            'rightarm': ['rarm', 'right arm', 'r-arm', 'rightarm'],
            'leftleg': ['lleg', 'left leg', 'l-leg', 'leftleg'],
            'rightleg': ['rleg', 'right leg', 'r-leg', 'rightleg']
        };
        
        const searchTerms = bodyPartMap[bodyPart.toLowerCase()] || [bodyPart.toLowerCase()];
        
        currentInjuries = currentInjuries.filter(injury => {
            const injuryPart = injury.bodyPart ? injury.bodyPart.replace('_doc', '').toLowerCase() : '';
            const injuryLabel = injury.label.toLowerCase();
            const shouldRemove = searchTerms.some(term => 
                injuryPart.includes(term) || injuryLabel.includes(term)
            );
            
            if (shouldRemove) {
                console.log(`Removing injury: ${injury.label}`);
            }
            
            return !shouldRemove; // Keep injuries that don't match
        });
        
        console.log(`Remaining injuries after healing ${bodyPart}:`, currentInjuries);
        
        console.log(`Remaining injuries after healing ${bodyPart}:`, currentInjuries);
        $(`.${bodyPart.charAt(0).toUpperCase() + bodyPart.slice(1)}_doc`).hide();
        $(".LArm_doc").hide();
        $(".RArm_doc").hide();
        $(".LLeg_doc").hide();
        $(".RLeg_doc").hide();
        $(".Head_doc").hide();
        $(".Neck_doc").hide();
        $(".Chest_doc").hide();
        $(".Pelvis_doc").hide();
        populateInjuries(currentInjuries);
        console.log(`✓ ${bodyPart} fully healed to 100%`);
        if (currentInjuries.length === 0 && shouldShowRevive()) {
            $(".comb-list").hide();
            $(".rev-list").show();
            console.log("All injuries healed - patient ready for revival");
        }
    } else {
        $.post("https://mythic-police/healBodyPart", JSON.stringify({
            patientId: currentPatient.serverId,
            bodyPart: bodyPart,
            bone: boneId,
            injuries: injuries,
            requiredItem: requiredItem
        }));
    }
}

function shouldShowRevive() {
    let allHealthy = true;
    $(".bone-item").each(function() {
        const health = parseInt($(this).find(".bone-item-per").text());
        if (health < 100) {
            allHealthy = false;
            return false; // break
        }
    });
    return allHealthy && currentInjuries.length === 0;
}

function createBoneMarkers(bones) {
    $(".bone-list").html("");
    bones.forEach(bone => {
        const health = bone.health || 100;
        let offsetX = 0;
        let offsetY = 0;
        if (bone.id === 'head') {
            offsetY = -0.08; // Above head
        } else if (bone.id === 'neck') {
            offsetX = 0.12; // Right of neck
        } else if (bone.id === 'chest') {
            offsetX = -0.15; // Left of chest
        } else if (bone.id === 'pelvis') {
            offsetX = 0.12; // Right of pelvis
        } else if (bone.id === 'leftArm') {
            offsetX = -0.08; // Further left from left arm
        } else if (bone.id === 'rightArm') {
            offsetX = 0.08; // Further right from right arm
        } else if (bone.id === 'leftLeg') {
            offsetX = -0.06; // Left of left leg
            offsetY = 0.05;
        } else if (bone.id === 'rightLeg') {
            offsetX = 0.06; // Right of right leg
            offsetY = 0.05;
        }
        
        const style = `
            top: ${(bone.screenY + offsetY) * 100}%;
            left: ${(bone.screenX + offsetX) * 100}%;
            transform: translate(-50%, -50%);
        `;
        
        const html = `
            <div class="bone-item" 
                 style="${style}" 
                 data-bone="${bone.id}"
                 data-part="${bone.part}">
                <div class="bone-item-label">${bone.label}</div>
                <div class="bone-item-per">${Math.round(health)}%</div>
            </div>
        `;
        $(".bone-list").append(html);
    });
    $(document).on("click", ".bone-item", function() {
        const bodyPart = $(this).data("part");
        const boneId = $(this).data("bone");
        showBodyPartInjuries(bodyPart, boneId);
    });
}

let selectedBodyPart = null;
let currentInjuries = [];

function setupDragAndDrop() {
    $(document).on("mousedown", ".ic-img", function(e) {
        e.preventDefault();
        const $item = $(this);
        const itemName = $item.data("item");
        const itemLabel = $item.data("label");
        const $clone = $('<div class="dragging-item"></div>');
        $clone.html($item.html());
        $clone.css({
            position: "fixed",
            left: e.pageX - 25,
            top: e.pageY - 25,
            width: "50px",
            height: "50px",
            "z-index": 10000,
            "pointer-events": "none",
            "background": "rgba(92, 219, 173, 0.3)",
            "border": "2px solid rgba(92, 219, 173, 0.8)",
            "border-radius": "8px",
            "display": "flex",
            "align-items": "center",
            "justify-content": "center",
            "font-size": "1.5rem",
            "color": "#5cdbad",
            "box-shadow": "0 0 20px rgba(92, 219, 173, 0.5)",
            "cursor": "grabbing"
        });
        
        $("body").append($clone);
        
        $(document).on("mousemove.drag", function(e) {
            $clone.css({
                left: e.pageX - 20,
                top: e.pageY - 20
            });
            $(".bone-item").removeClass("drop-target");
            const elementAtPoint = document.elementFromPoint(e.pageX, e.pageY);
            const $bone = $(elementAtPoint).closest(".bone-item");
            if ($bone.length) {
                $bone.addClass("drop-target");
            }
        });
        
        $(document).on("mouseup.drag", function(e) {
            $(document).off("mousemove.drag mouseup.drag");
            $clone.remove();
            const elementAtPoint = document.elementFromPoint(e.pageX, e.pageY);
            const $bone = $(elementAtPoint).closest(".bone-item");
            
            if ($bone.length) {
                const boneId = $bone.data("bone");
                const bodyPart = $bone.data("part");
                
                if (!isTestMode) {
                    $.post("https://mythic-police/treatBodyPart", JSON.stringify({
                        patientId: currentPatient.serverId,
                        item: itemName,
                        itemLabel: itemLabel,
                        bone: boneId,
                        bodyPart: bodyPart
                    }), function(response) {
                        console.log("Treatment response:", response);
                    });
                } else {
                    console.log(`Treatment: Used ${itemLabel} on ${bodyPart} (${boneId})`);
                    const currentHealth = parseInt($bone.find(".bone-item-per").text());
                    const newHealth = Math.min(100, currentHealth + 15);
                    updateBodyPartHealth(bodyPart, newHealth);
                    $bone.find(".bone-item-per").text(`${newHealth}%`);
                    console.log(`✓ ${bodyPart} healed from ${currentHealth}% to ${newHealth}%`);
                }
            }
            
            $(".bone-item").removeClass("drop-target");
        });
    });
}

function updateBodyPartHealth(part, health) {
    const healthColor = getHealthColor(health);
    $(`.${part}-perc`).text(`${Math.round(health)}%`);
    $(`.${part}-status`).css({
        width: `${health}%`,
        background: healthColor
    });
}

function updateInjuries(injuries) {
    populateInjuries(injuries);
}

function getHealthColor(health) {
    if (health >= 75) return '#5cdbad63';
    if (health >= 50) return 'rgba(255, 193, 7, 0.4)';
    if (health >= 25) return 'rgba(255, 152, 0, 0.4)';
    return 'rgba(219, 92, 105, 0.4)';
}

function getItemIcon(itemName) {
    const icons = {
        bandage: 'bandage',
        medkit: 'briefcase-medical',
        traumakit: 'kit-medical',
        painkillers: 'pills',
        morphine: 'syringe',
        gauze: 'bandage',
        splint: 'bone',
        defib: 'bolt'
    };
    
    return icons[itemName.toLowerCase()] || 'first-aid';
}
