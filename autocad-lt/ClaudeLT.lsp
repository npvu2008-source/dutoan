;;; ClaudeLT.lsp - Tich hop Claude vao AutoCAD LT 2024+ (Windows)
;;; File nay CO Y chi dung ky tu ASCII de khong loi font khi nap.
;;; Lenh: CLAUDE, CLAUDEKL, CLAUDEBG, CLAUDENHAN
;;; Du lieu Claude tra ve chi duoc doc bang (read), KHONG BAO GIO (eval).

(vl-load-com)
(setq *clt-dir* (strcat (cond ((getenv "LOCALAPPDATA")) ("C:")) "\\ClaudeLT"))
(if (not *clt-job*) (setq *clt-job* nil))

(defun clt:try (fn args / r)
  (setq r (vl-catch-all-apply fn args))
  (if (vl-catch-all-error-p r) nil r))

(defun clt:dxf (code ed) (cdr (assoc code ed)))
(defun clt:num (n) (if (numberp n) (rtos n 2 6) ""))
(defun clt:pt (p) (strcat (clt:num (car p)) "," (clt:num (cadr p))))
(defun clt:clean (s) (if (= (type s) 'STR) (vl-string-translate "\t\n\r" "   " s) ""))

(defun clt:open-write (f / h)
  ;; tham so "utf8" co tu AutoCAD 2021
  (cond ((clt:try 'open (list f "w" "utf8"))) ((open f "w"))))

;; Cac layer dang tat hoac dong bang -> khong tinh khoi luong
(defun clt:hidden-layers (/ r l)
  (setq r (tblnext "LAYER" T))
  (while r
    (if (or (minusp (clt:dxf 62 r)) (= 1 (logand 1 (clt:dxf 70 r))))
      (setq l (cons (strcase (clt:dxf 2 r)) l)))
    (setq r (tblnext "LAYER")))
  l)

(defun clt:text (ed / s)
  (setq s "")
  (foreach g ed (if (= (car g) 3) (setq s (strcat s (cdr g)))))
  (strcat s (cond ((clt:dxf 1 ed)) (""))))

(defun clt:attribs (e ed / s a)
  (setq s "")
  (if (= 1 (clt:dxf 66 ed))
    (progn
      (setq e (entnext e))
      (while (and e (setq a (entget e)) (= "ATTRIB" (clt:dxf 0 a)))
        (setq s (strcat s (clt:dxf 2 a) "=" (clt:dxf 1 a) "; ") e (entnext e)))))
  s)

(defun clt:points (ed / s n)
  (setq s "" n 0)
  (foreach g ed
    (if (= (car g) 10)
      (progn
        (setq n (1+ n))
        (if (<= n 40) (setq s (strcat s (clt:pt (cdr g)) " "))))))
  (if (> n 40) (strcat s "...(" (itoa n) " dinh)") s))

;; 1 doi tuong -> 1 dong: E handle type layer closed length area block count info err
(defun clt:entity-line (e / ed typ closed len area blk cnt info err)
  (setq ed (entget e) typ (clt:dxf 0 ed)
        closed "0" blk "" cnt 1 info "" err "0")
  (cond
    ((member typ '("LINE" "ARC" "CIRCLE" "LWPOLYLINE" "POLYLINE" "ELLIPSE" "SPLINE"))
     (setq len (clt:try '(lambda (x) (vlax-curve-getDistAtParam x (vlax-curve-getEndParam x))) (list e)))
     (if (null len) (setq err "1"))
     (if (clt:try 'vlax-curve-isClosed (list e))
       (progn
         (setq closed "1" area (clt:try 'vlax-curve-getArea (list e)))
         (if (null area) (setq err "1"))))
     (setq info
       (cond
         ((= typ "LINE") (strcat (clt:pt (clt:dxf 10 ed)) " " (clt:pt (clt:dxf 11 ed))))
         ((member typ '("CIRCLE" "ARC"))
          (strcat "tam " (clt:pt (clt:dxf 10 ed)) " R=" (clt:num (clt:dxf 40 ed))))
         ((= typ "LWPOLYLINE") (clt:points ed))
         (T ""))))
    ((member typ '("HATCH" "REGION"))
     (setq closed "1"
           area (clt:try '(lambda (x) (vla-get-Area (vlax-ename->vla-object x))) (list e)))
     (if (null area) (setq err "1"))
     (if (= typ "HATCH") (setq info (strcat "mau " (clt:dxf 2 ed)))))
    ((= typ "INSERT")
     (setq blk (cond ((clt:try '(lambda (x) (vla-get-EffectiveName (vlax-ename->vla-object x))) (list e)))
                     ((clt:dxf 2 ed)))
           cnt (* (max 1 (cond ((clt:dxf 70 ed)) (1))) (max 1 (cond ((clt:dxf 71 ed)) (1))))
           info (strcat "tai " (clt:pt (clt:dxf 10 ed)) " " (clt:attribs e ed))))
    ((member typ '("TEXT" "MTEXT"))
     (setq info (strcat "tai " (clt:pt (clt:dxf 10 ed)) " \"" (clt:text ed) "\"")))
    ((= typ "DIMENSION")
     (setq info (strcat "do duoc " (clt:num (clt:dxf 42 ed)) " ghi de \"" (cond ((clt:dxf 1 ed)) ("")) "\""))))
  (strcat "E\t" (clt:dxf 5 ed) "\t" typ "\t" (clt:clean (clt:dxf 8 ed)) "\t" closed "\t"
          (clt:num len) "\t" (clt:num area) "\t" (clt:clean blk) "\t" (itoa cnt) "\t"
          (clt:clean info) "\t" err))

(defun clt:head (h k v) (write-line (strcat "H\t" k "\t" (clt:clean v)) h))

;; Ghi yeu cau ra file. Tra ve ma cong viec.
(defun clt:write-job (mode question ss / id base h i e lay hid skipped)
  (setq id (strcat (vl-string-translate "." "_" (rtos (getvar "CDATE") 2 6)) "_" (itoa (getvar "MILLISECS"))))
  (vl-mkdir *clt-dir*)
  (vl-mkdir (strcat *clt-dir* "\\jobs"))
  (vl-mkdir (strcat *clt-dir* "\\jobs\\" id))
  (setq base (strcat *clt-dir* "\\jobs\\" id "\\") h (clt:open-write (strcat base "req.tmp")))
  (if (null h)
    (progn (princ (strcat "\nKhong ghi duoc vao " base)) nil)
    (progn
      (clt:head h "mode" mode)
      (clt:head h "question" question)
      (clt:head h "dwgname" (getvar "DWGNAME"))
      (clt:head h "dwgprefix" (getvar "DWGPREFIX"))
      (clt:head h "insunits" (itoa (getvar "INSUNITS")))
      (clt:head h "textsize" (clt:num (getvar "TEXTSIZE")))
      (clt:head h "viewctr" (clt:pt (trans (getvar "VIEWCTR") 1 0)))
      (setq i 0 skipped 0 hid (clt:hidden-layers))
      (if ss
        (repeat (sslength ss)
          (setq e (ssname ss i) i (1+ i) lay (strcase (clt:dxf 8 (entget e))))
          (if (member lay hid)
            (setq skipped (1+ skipped))
            (write-line (clt:entity-line e) h))))
      (clt:head h "skipped" (itoa skipped))
      (close h)
      (vl-file-rename (strcat base "req.tmp") (strcat base "req.txt"))
      (if (> i 0)
        (princ (strcat "\nDa doc " (itoa (- i skipped)) " doi tuong"
                       (if (> skipped 0) (strcat ", bo qua " (itoa skipped) " tren layer tat/dong bang") "") ".")))
      id)))

(defun clt:launch (id)
  (if (not (clt:try 'startapp
             (list "powershell.exe"
                   (strcat "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \""
                           *clt-dir* "\\ClaudeLT.ps1\" -Job " id))))
    (princ (strcat "\nKhong tu chay duoc tro ly. Hay mo file " *clt-dir*
                   "\\Tro-ly-chay-nen.cmd (de cua so do mo), AutoCAD se tiep tuc."))))

(defun clt:wait (id / f n)
  (setq f (strcat *clt-dir* "\\jobs\\" id "\\out.txt") n 0)
  (princ "\nDang xu ly (nhan ESC de lam viec khac, lay ket qua sau bang CLAUDENHAN) ")
  (while (and (not (findfile f)) (< n 1200))
    (command "_.DELAY" 500)
    (setq n (1+ n))
    (if (= 0 (rem n 6)) (princ ".")))
  (if (findfile f) f (progn (princ "\nQua 10 phut chua co ket qua. Thu lai bang CLAUDENHAN.") nil)))

(defun clt:ensure-layer (name)
  (if (not (tblsearch "LAYER" name))
    (entmake (list '(0 . "LAYER") '(100 . "AcDbSymbolTableRecord") '(100 . "AcDbLayerTableRecord")
                   (cons 2 name) '(70 . 0) '(62 . 1) '(6 . "Continuous")))))

(defun clt:ensure-style ()
  (if (not (tblsearch "STYLE" "CLAUDE"))
    (entmake (list '(0 . "STYLE") '(100 . "AcDbSymbolTableRecord") '(100 . "AcDbTextStyleTableRecord")
                   '(2 . "CLAUDE") '(70 . 0) '(40 . 0.0) '(41 . 1.0) '(50 . 0.0) '(71 . 0)
                   '(42 . 2.5) '(3 . "arial.ttf") '(4 . "")))))

;; a = ("ACT" kind layer closed radius height text ((x y) ...))
(defun clt:draw (a / kind lay closed rad ht txt pts)
  (setq kind (nth 1 a) lay (nth 2 a) closed (nth 3 a) rad (nth 4 a)
        ht (nth 5 a) txt (nth 6 a) pts (nth 7 a))
  (clt:ensure-layer lay)
  (cond
    ((= kind "LINE")
     (entmake (list '(0 . "LINE") (cons 8 lay) (cons 10 (append (car pts) '(0.0)))
                    (cons 11 (append (cadr pts) '(0.0))))))
    ((= kind "POLYLINE")
     (entmake (append (list '(0 . "LWPOLYLINE") '(100 . "AcDbEntity") (cons 8 lay) '(100 . "AcDbPolyline")
                            (cons 90 (length pts)) (cons 70 closed))
                      (mapcar '(lambda (p) (cons 10 p)) pts))))
    ((= kind "CIRCLE")
     (entmake (list '(0 . "CIRCLE") (cons 8 lay) (cons 10 (append (car pts) '(0.0))) (cons 40 rad))))
    ((= kind "TEXT")
     (clt:ensure-style)
     (entmake (list '(0 . "TEXT") (cons 8 lay) (cons 10 (append (car pts) '(0.0)))
                    (cons 40 ht) (cons 1 txt) '(7 . "CLAUDE"))))))

(defun clt:receive (f / h line item acts ans ok)
  (setq h (open f "r"))
  (while (setq line (read-line h))
    (setq item (clt:try 'read (list line)))
    (cond
      ((not (listp item)) nil)
      ((= (car item) "MSG") (princ (strcat "\n" (cadr item))))
      ((= (car item) "ACT") (setq acts (cons item acts)))))
  (close h)
  (setq acts (reverse acts) *clt-job* nil)
  (if acts
    (progn
      (initget "Co Khong")
      (setq ans (getkword (strcat "\nClaude de xuat ve " (itoa (length acts))
                                  " doi tuong tren layer CLAUDE_*. Ve khong? [Co/Khong] <Khong>: ")))
      (if (= ans "Co")
        (progn
          (setq ok 0)
          (command "_.UNDO" "_BEgin")
          (foreach a acts (if (clt:try 'clt:draw (list a)) (setq ok (1+ ok))))
          (command "_.UNDO" "_End")
          (princ (strcat "\nDa ve " (itoa ok) "/" (itoa (length acts)) " doi tuong. Go U de huy tat ca."))))))
  (princ))

(defun clt:run (mode question ss / *error* echo f)
  (setq echo (getvar "CMDECHO"))
  (defun *error* (m)
    (setvar "CMDECHO" echo)
    (if *clt-job* (princ "\nDa dung cho. Go CLAUDENHAN de lay ket qua khi xong.")
      (princ (strcat "\nLoi: " m)))
    (princ))
  (setvar "CMDECHO" 0)
  (if (setq *clt-job* (clt:write-job mode question ss))
    (progn
      (clt:launch *clt-job*)
      (if (setq f (clt:wait *clt-job*)) (clt:receive f))))
  (setvar "CMDECHO" echo)
  (princ))

(defun clt:select (allow-all / ss)
  (cond
    ((ssget "_I"))
    ((progn
       (princ (if allow-all "\nChon doi tuong can boc khoi luong (Enter = tat ca khong gian hien tai):"
                            "\nChon doi tuong gui kem (Enter = khong gui gi):"))
       (ssget)))
    (allow-all (ssget "_A" (list (cons 410 (getvar "CTAB")))))))

(defun c:CLAUDE (/ ss q)
  (setq ss (clt:select nil) q (getstring T "\nHoi / yeu cau Claude: "))
  (if (/= q "") (clt:run "ask" q ss))
  (princ))

(defun c:CLAUDEKL (/ ss)
  (if (setq ss (clt:select T)) (clt:run "kl" "" ss) (princ "\nKhong co doi tuong."))
  (princ))

(defun c:CLAUDEBG (/ ss q)
  (if (setq ss (clt:select T))
    (progn
      (setq q (getstring T "\nGhi chu cho bao gia (VD: tuong cao 2.8m, son 2 mat) <bo qua>: "))
      (clt:run "bg" q ss))
    (princ "\nKhong co doi tuong."))
  (princ))

(defun c:CLAUDENHAN (/ f)
  (cond
    ((not *clt-job*) (princ "\nKhong co yeu cau nao dang cho."))
    ((findfile (setq f (strcat *clt-dir* "\\jobs\\" *clt-job* "\\out.txt"))) (clt:receive f))
    (T (princ "\nChua xong, thu lai sau it giay.")))
  (princ))

(princ "\nClaudeLT da nap. Lenh: CLAUDE (hoi/ve), CLAUDEKL (khoi luong), CLAUDEBG (bao gia), CLAUDENHAN (nhan ket qua).")
(princ)
