// Check and validate input PIN against local storage PIN
function checkPw() {
  var inp = document.getElementById('pwInput');
  var v = inp ? inp.value : '';
  if (v === getPW()) {
    document.getElementById('passwordScreen').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    inp.value = '';
    loadData();
  } else {
    document.getElementById('pwError').textContent = 'Incorrect PIN';
    inp.value = '';
    setTimeout(function() {
      document.getElementById('pwError').textContent = '';
    }, 2000);
  }
}

// Lock terminal and return to PIN screen
function lockApp() {
  document.getElementById('app').style.display = 'none';
  document.getElementById('passwordScreen').style.display = 'flex';
}

// Update application PIN
function changePw() {
  var o = document.getElementById('oldPw').value;
  var n = document.getElementById('newPw').value;
  var c = document.getElementById('cfPw').value;
  var err = document.getElementById('pwChgErr');

  if (o !== getPW()) {
    err.textContent = 'Current PIN incorrect';
    return;
  }
  if (n.length < 4) {
    err.textContent = 'Minimum 4 characters';
    return;
  }
  if (n !== c) {
    err.textContent = 'PINs do not match';
    return;
  }

  localStorage.setItem('txbt_pw', n);
  closeModal('changePwModal');
  toast('Terminal PIN updated!', 'ok');

  ['oldPw', 'newPw', 'cfPw'].forEach(function(id) {
    document.getElementById(id).value = '';
  });
  err.textContent = '';
}
