// 替换成你自己的Supabase信息
const SUPABASE_URL = "https://qzdbhyzrnzhxhpuzzono.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF6ZGJoeXpybmh6eGhwdXp6b25vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkzNTcxNzMsImV4cCI6MjA5NDkzMzE3M30.Nbfr6v87K1SJSj9CK1LE-gnZBwTgaGIJiaZXAfi05t8";

// 初始化Supabase客户端
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 全局变量
let currentUser = null;
let currentType = "all";

// 页面加载时检查登录状态
document.addEventListener("DOMContentLoaded", async () => {
  console.log("页面加载完成，开始初始化");
  
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    currentUser = user;
    showApp();
    loadProfile();
    loadItems();
  } else {
    showAuth();
  }

  bindEvents();
  console.log("初始化完成");
});

// 显示登录/注册页面
function showAuth() {
  document.getElementById("auth-section").classList.remove("hidden");
  document.getElementById("app-section").classList.add("hidden");
}

// 显示主应用页面
function showApp() {
  document.getElementById("auth-section").classList.add("hidden");
  document.getElementById("app-section").classList.remove("hidden");
}

// 绑定所有事件
function bindEvents() {
  // 登录按钮
  document.getElementById("login-btn").addEventListener("click", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;

    console.log("尝试登录：", email);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    
    if (error) {
      console.error("登录失败：", error);
      alert("登录失败：" + error.message);
    } else {
      console.log("登录成功");
      window.location.reload();
    }
  });

  // 注册按钮
  document.getElementById("register-btn").addEventListener("click", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const nickname = document.getElementById("nickname").value;

    if (!nickname) {
      alert("请填写昵称");
      return;
    }

    console.log("尝试注册：", email, nickname);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name: nickname }
      }
    });

    if (error) {
      console.error("注册失败：", error);
      alert("注册失败：" + error.message);
    } else {
      console.log("注册成功");
      alert("注册成功！请查收邮件验证后登录（如果没收到，去垃圾邮件里找找）");
    }
  });

  // 退出登录按钮
  document.getElementById("user-info").addEventListener("click", async (e) => {
    if (e.target.id === "logout-btn") {
      await supabase.auth.signOut();
      window.location.reload();
    }
  });

  // 添加收藏按钮
  document.getElementById("add-item-btn").addEventListener("click", () => {
    document.getElementById("add-item-modal").classList.remove("hidden");
  });

  // 关闭弹窗按钮
  document.getElementById("close-modal-btn").addEventListener("click", () => {
    document.getElementById("add-item-modal").classList.add("hidden");
    document.getElementById("add-item-form").reset();
  });

  // 添加收藏表单提交
  document.getElementById("add-item-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    await addItem();
  });

  // 分类标签切换
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      e.target.classList.add("active");
      currentType = e.target.dataset.type;
      loadItems();
    });
  });
}

// 加载并显示用户信息
async function loadProfile() {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .single();

  if (error) {
    console.error("加载个人信息失败：", error);
    return;
  }

  // 显示用户信息
  document.getElementById("user-info").innerHTML = `
    <span class="text-gray-700">${profile.nickname}</span>
    <button id="logout-btn" class="text-sm text-gray-500 hover:text-gray-700">退出</button>
  `;

  // 显示个人资料
  document.getElementById("profile-info").innerHTML = `
    <p><strong>昵称：</strong>${profile.nickname}</p>
    <p><strong>邮箱：</strong>${profile.email}</p>
    <p><strong>我的邀请码：</strong><span class="font-mono bg-gray-100 px-2 py-1 rounded">${profile.invite_code}</span></p>
  `;

  // 加载情侣信息
  loadPartnerInfo(profile);
}

// 加载并显示情侣信息
async function loadPartnerInfo(profile) {
  const partnerInfoDiv = document.getElementById("partner-info");

  // 如果已经绑定了情侣
  if (profile.partner_id) {
    const { data: partner, error } = await supabase
      .from("profiles")
      .select("nickname, email")
      .eq("id", profile.partner_id)
      .single();

    if (!error && partner) {
      partnerInfoDiv.innerHTML = `
        <div class="p-4 bg-pink-50 rounded-lg">
          <p class="text-pink-600 font-medium">💕 已绑定情侣</p>
          <p class="mt-2"><strong>昵称：</strong>${partner.nickname}</p>
          <p><strong>邮箱：</strong>${partner.email}</p>
        </div>
      `;
      return;
    }
  }

  // 如果没有绑定，显示绑定表单
  partnerInfoDiv.innerHTML = `
    <p class="text-gray-500 text-sm mb-4">输入对方的邀请码，绑定成为情侣</p>
    <form id="bind-partner-form" class="space-y-4">
      <div>
        <input type="text" id="partner-invite-code" placeholder="请输入邀请码" class="block w-full rounded-md border-gray-300 shadow-sm focus:border-pink-500 focus:ring-pink-500">
      </div>
      <button type="submit" class="w-full bg-pink-600 text-white py-2 px-4 rounded-md hover:bg-pink-700">绑定情侣</button>
    </form>
  `;

  // 绑定表单提交事件
  document.getElementById("bind-partner-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const inviteCode = document.getElementById("partner-invite-code").value.trim();

    if (!inviteCode) {
      alert("请输入邀请码");
      return;
    }

    // 根据邀请码查询对方
    const { data: partner, error } = await supabase
      .from("profiles")
      .select("id")
      .eq("invite_code", inviteCode)
      .single();

    if (error || !partner) {
      alert("邀请码无效，请检查后重试");
      return;
    }

    if (partner.id === currentUser.id) {
      alert("不能绑定自己哦");
      return;
    }

    // 更新自己的partner_id
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ partner_id: partner.id })
      .eq("id", currentUser.id);

    if (updateError) {
      alert("绑定失败：" + updateError.message);
    } else {
      alert("绑定成功！");
      loadProfile(); // 重新加载个人信息
    }
  });
}

// 添加新收藏
async function addItem() {
  const type = document.getElementById("item-type").value;
  const title = document.getElementById("item-title").value;
  const detail = document.getElementById("item-detail").value;
  const note = document.getElementById("item-note").value;

  const { error } = await supabase
    .from("items")
    .insert([
      {
        type,
        title,
        detail: { content: detail },
        note,
        creator_id: currentUser.id
      }
    ]);

  if (error) {
    alert("添加失败：" + error.message);
  } else {
    alert("添加成功！");
    document.getElementById("add-item-modal").classList.add("hidden");
    document.getElementById("add-item-form").reset();
    loadItems(); // 重新加载列表
  }
}

// 加载收藏列表
async function loadItems() {
  let query = supabase.from("items").select("*").eq("creator_id", currentUser.id);

  // 如果不是全部类型，添加过滤条件
  if (currentType !== "all") {
    query = query.eq("type", currentType);
  }

  // 按创建时间倒序排列
  const { data: items, error } = await query.order("created_at", { ascending: false });

  if (error) {
    console.error("加载收藏失败：", error);
    return;
  }

  const itemsListDiv = document.getElementById("items-list");

  if (items.length === 0) {
    itemsListDiv.innerHTML = `<p class="text-gray-500 text-center py-8">还没有收藏，点击右上角按钮添加一个吧~</p>`;
    return;
  }

  // 生成列表HTML
  itemsListDiv.innerHTML = items.map(item => `
    <div class="item-card ${item.status === 'done' ? 'done' : ''}" data-id="${item.id}">
      <div class="flex justify-between items-start">
        <div>
          <h4 class="item-title font-medium text-lg">${getTypeIcon(item.type)} ${item.title}</h4>
          <p class="text-gray-500 text-sm mt-1">${item.detail.content || ''}</p>
          ${item.note ? `<p class="text-gray-600 mt-2 italic">"${item.note}"</p>` : ''}
          <p class="text-gray-400 text-xs mt-2">创建于 ${new Date(item.created_at).toLocaleString()}</p>
        </div>
        <div class="flex gap-2">
          <button class="toggle-done-btn text-sm px-2 py-1 rounded ${item.status === 'done' ? 'bg-gray-200 text-gray-600' : 'bg-green-100 text-green-600'}">
            ${item.status === 'done' ? '取消完成' : '标记完成'}
          </button>
          <button class="delete-btn text-sm px-2 py-1 rounded bg-red-100 text-red-600">删除</button>
        </div>
      </div>
    </div>
  `).join('');

  // 绑定标记完成和删除事件
  bindItemEvents();
}

// 根据类型返回图标
function getTypeIcon(type) {
  switch (type) {
    case 'food': return '🍜';
    case 'movie': return '🎬';
    case 'book': return '📚';
    default: return '';
  }
}

// 绑定收藏条目的事件
function bindItemEvents() {
  // 标记完成/取消完成
  document.querySelectorAll(".toggle-done-btn").forEach(btn => {
    btn.addEventListener("click", async (e) => {
      const itemId = e.target.closest(".item-card").dataset.id;
      const currentStatus = e.target.textContent.includes("标记完成") ? "wish" : "done";
      const newStatus = currentStatus === "wish" ? "done" : "wish";

      const { error } = await supabase
        .from("items")
        .update({ status: newStatus, done_at: newStatus === "done" ? new Date() : null })
        .eq("id", itemId);

      if (!error) {
        loadItems();
      }
    });
  });

  // 删除收藏
  document.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", async (e) => {
      if (!confirm("确定要删除这条收藏吗？")) {
        return;
      }

      const itemId = e.target.closest(".item-card").dataset.id;
      const { error } = await supabase
        .from("items")
        .delete()
        .eq("id", itemId);

      if (!error) {
        loadItems();
      }
    });
  });
}