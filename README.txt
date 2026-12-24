صفحة عملاء الجنبيهي — ملفات مستقلة

المحتويات:
- index.html : الصفحة الرئيسية ونافذة تفاصيل العميل.
- style.css : تصميم أسود وذهبي متجاوب للموبايل والكمبيوتر.
- app.js : البحث، تجميع العملاء، تفاصيل الأجهزة، الدفعات.
- firebase-config.js : إعدادات الاتصال بقاعدة Firebase.
- README.txt : تعليمات التشغيل.

التوصيل بقاعدة البيانات الحالية:
1) افتح Firebase Console للمشروع repairshop-e2483.
2) من Project settings > General > Your apps انسخ إعدادات تطبيق الويب.
3) ضع القيم الحقيقية في firebase-config.js مكان النصوص التوضيحية.
4) تأكد أن databaseURL هو رابط Realtime Database الصحيح لمشروعك.
5) ارفع الملفات على استضافة HTTPS مثل GitHub Pages أو Netlify.

مسارات Realtime Database المستخدمة:
- /devices                         قراءة سجلات الأجهزة الموجودة.
- /management/clients              حفظ العملاء المضافين من هذه الصفحة.
- /management/clientPayments       حفظ دفعات العملاء.
- /management/transactions         تسجيل الدفعة كإيراد حتى تظهر في تقارير النظام المالي.

مهم:
- الصفحة لا تنشئ مشروع Firebase جديداً ولا تحذف أو تعدل سجلات الأجهزة الحالية.
- يتم ربط سجلات الصيانة بالعميل من الاسم/رقم الهاتف الموجود في سجل الجهاز.
- حتى تظهر أجهزة العميل القديمة، يجب أن يحتوي سجل الجهاز على name أو customerName أو clientName، ويفضل phone أو customerPhone أو clientPhone.
- حقول السيريال المدعومة: serialNumber أو serial.
- حقول IMEI المدعومة: imei1 وimei2 أو imei.
- حقول المبالغ المدعومة: cost أو totalCost أو price، والمدفوع السابق paid أو paidAmount أو advance.
- حقول التاريخ المدعومة: receiveDate أو receivedAt أو createdAt، وdeliveryDate أو expectedDelivery، وactualDeliveryDate أو deliveredAt.
- عند تسجيل دفعة من الصفحة، تُضاف إلى clientPayments وتُسجل كإيراد في transactions. لا تُعدّل قيمة paid داخل سجل الجهاز حتى لا تتكرر الدفعة في الحساب.
- راجع قواعد أمان Firebase. لا تجعل قاعدة البيانات مفتوحة للعامة. استخدم Firebase Authentication وقواعد صلاحيات مناسبة قبل الاستخدام الفعلي.
- هذه نسخة واجهة مستقلة؛ إذا كانت أسماء الحقول أو مسارات مشروعك مختلفة، يلزم مواءمتها قبل اعتمادها في التشغيل اليومي.

التشغيل المحلي:
يمكن فتح index.html بعد إعداد Firebase، أو تشغيل مجلد الملفات عبر استضافة محلية/HTTPS.
